/**
 * Section-B Coffee (SBC) — Google Maps 5-Star Reviews Auto-Collector
 * Supports Official Google Places API v1 (places.googleapis.com) and SerpApi Google Maps Reviews.
 * Filters strictly for 5-star reviews, deduplicates by author+timestamp, and preserves
 * Approved / Disapproved / Pending moderation state.
 */
const crypto = require('crypto');

function hashId(input) {
  return crypto.createHash('sha1').update(String(input)).digest('hex').slice(0, 14);
}

function getEffectiveKeys(config) {
  return {
    googleKey: (process.env.GOOGLE_PLACES_API_KEY || config?.googlePlacesApiKey || '').trim(),
    serpKey: (process.env.SERPAPI_KEY || config?.serpApiKey || '').trim(),
  };
}

async function resolveMapsUrlToQuery(mapsUrl) {
  if (!mapsUrl) return '';
  try {
    const res = await fetch(mapsUrl, { method: 'GET', redirect: 'follow' });
    const finalUrl = res.url || mapsUrl;
    // Try extracting place title from `/maps/place/<Place+Name>/`
    const match = finalUrl.match(/\/maps\/place\/([^/@?]+)/);
    if (match && match[1]) {
      return decodeURIComponent(match[1].replace(/\+/g, ' '));
    }
    return finalUrl;
  } catch (_) {
    return mapsUrl;
  }
}

async function resolvePlaceId(loc, googleKey) {
  if (!googleKey) {
    throw new Error('Google Places API Key is required to auto-resolve Place IDs.');
  }
  const query = loc.searchQuery || (await resolveMapsUrlToQuery(loc.mapsUrl)) || loc.name;
  const res = await fetch('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': googleKey,
      'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress',
    },
    body: JSON.stringify({ textQuery: query }),
  });

  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Places Search failed (${res.status}): ${txt.slice(0, 180)}`);
  }
  const data = await res.json();
  const top = data.places?.[0];
  if (!top?.id) {
    throw new Error(`No matching Google Place found for "${query}". Paste Place ID manually.`);
  }
  return { placeId: top.id, displayName: top.displayName?.text || loc.name, address: top.formattedAddress || '' };
}

async function fetchReviewsViaGooglePlaces(placeId, googleKey) {
  const cleanId = encodeURIComponent(placeId.replace(/^places\//, ''));
  const res = await fetch(
    `https://places.googleapis.com/v1/places/${cleanId}?fields=id,displayName,rating,userRatingCount,reviews&key=${encodeURIComponent(googleKey)}`
  );
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Google Places error (${res.status}): ${txt.slice(0, 180)}`);
  }
  const data = await res.json();
  return (data.reviews || []).map((r) => ({
    authorName: r.authorAttribution?.displayName || 'Google Local Guide',
    authorPhoto: r.authorAttribution?.photoUri || '',
    rating: Number(r.rating) || 0,
    quote: (r.originalText?.text || r.text?.text || '').trim(),
    publishedAt: r.publishTime || new Date().toISOString(),
    externalId: `gmaps_${hashId(cleanId + '_' + (r.authorAttribution?.displayName || '') + '_' + (r.publishTime || r.relativePublishTimeDescription || ''))}`,
  }));
}

async function fetchReviewsViaSerpApi(placeId, serpKey) {
  const cleanId = placeId.replace(/^places\//, '');
  const url = `https://serpapi.com/search.json?engine=google_maps_reviews&place_id=${encodeURIComponent(cleanId)}&sort_by=newestFirst&api_key=${encodeURIComponent(serpKey)}`;
  const res = await fetch(url);
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`SerpApi error (${res.status}): ${txt.slice(0, 180)}`);
  }
  const data = await res.json();
  return (data.reviews || []).map((r) => ({
    authorName: r.user?.name || 'Google Reviewer',
    authorPhoto: r.user?.thumbnail || '',
    rating: Number(r.rating) || 0,
    quote: (r.snippet || r.extracted_snippet?.original || '').trim(),
    publishedAt: r.iso_date || new Date().toISOString(),
    externalId: `gmaps_${hashId(cleanId + '_' + (r.review_id || (r.user?.name + r.iso_date)))}`,
  }));
}

async function syncGoogleMapsFiveStarReviews({ readData, writeData }) {
  const config = await readData('reviews_config.json');
  const reviews = await readData('reviews.json');
  const { googleKey, serpKey } = getEffectiveKeys(config);

  if (!googleKey && !serpKey) {
    return {
      ok: false,
      needsSetup: true,
      inserted: 0,
      skipped: 0,
      message: 'No Google Places API Key or SerpApi Key configured yet. Open Google Maps Sync Settings to add your key.',
    };
  }

  const existingExternalIds = new Set(reviews.map((r) => r.externalId).filter(Boolean));
  const themes = ['forest', 'caramel', 'espresso'];
  let totalInserted = 0;
  let totalSkipped = 0;
  const locationResults = [];

  for (const loc of config.locations || []) {
    if (!loc.enabled) continue;
    try {
      let placeId = (loc.placeId || '').trim();
      if (!placeId && googleKey) {
        const resolved = await resolvePlaceId(loc, googleKey);
        placeId = resolved.placeId;
        loc.placeId = placeId;
      }

      if (!placeId) {
        loc.lastError = 'Missing Google Place ID';
        locationResults.push({ id: loc.id, name: loc.name, inserted: 0, error: loc.lastError });
        continue;
      }

      const rawList =
        config.provider === 'serpapi' && serpKey
          ? await fetchReviewsViaSerpApi(placeId, serpKey)
          : googleKey
          ? await fetchReviewsViaGooglePlaces(placeId, googleKey)
          : await fetchReviewsViaSerpApi(placeId, serpKey);

      const minRating = Number(config.minRating || 5);
      const fiveStars = rawList.filter((r) => r.rating >= minRating && r.quote.length >= 6);

      let locInserted = 0;
      for (const item of fiveStars) {
        if (existingExternalIds.has(item.externalId)) {
          totalSkipped++;
          continue;
        }
        existingExternalIds.add(item.externalId);
        const initials = item.authorName
          .split(/\s+/)
          .map((n) => n[0])
          .join('')
          .slice(0, 2)
          .toUpperCase();

        reviews.unshift({
          id: 'rev-' + hashId(item.externalId),
          externalId: item.externalId,
          source: 'google_maps',
          locationId: loc.id,
          locationName: loc.name,
          mapsUrl: loc.mapsUrl,
          name: item.authorName,
          role: `Google Maps 5★ · ${loc.name}`,
          initials: initials || 'GM',
          theme: themes[reviews.length % themes.length],
          rating: 5,
          quote: item.quote,
          favoriteOrder: 'Verified Google Visit',
          status: config.autoApprove5Star ? 'approved' : 'pending',
          createdAt: item.publishedAt,
          syncedAt: new Date().toISOString(),
        });
        locInserted++;
        totalInserted++;
      }

      loc.lastSyncedAt = new Date().toISOString();
      loc.lastError = '';
      locationResults.push({ id: loc.id, name: loc.name, fetched: rawList.length, fiveStars: fiveStars.length, inserted: locInserted });
    } catch (err) {
      loc.lastError = err.message;
      locationResults.push({ id: loc.id, name: loc.name, inserted: 0, error: err.message });
    }
  }

  config.lastRunAt = new Date().toISOString();
  config.lastRunSummary = `Synced ${locationResults.length} locations: +${totalInserted} new 5★ reviews queued (${totalSkipped} duplicates skipped).`;

  if (totalInserted > 0) {
    await writeData('reviews.json', reviews);
  }
  await writeData('reviews_config.json', config);

  return {
    ok: true,
    inserted: totalInserted,
    skipped: totalSkipped,
    summary: config.lastRunSummary,
    results: locationResults,
  };
}

module.exports = {
  getEffectiveKeys,
  resolvePlaceId,
  syncGoogleMapsFiveStarReviews,
};
