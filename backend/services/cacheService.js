import NodeCache from 'node-cache';

// TTL: 10 minutes for search results, 1 hour for paper details
const searchCache = new NodeCache({ stdTTL: 600, checkperiod: 120 });
const paperCache = new NodeCache({ stdTTL: 3600, checkperiod: 300 });

export const getCached = (cache, key) => cache.get(key);
export const setCache = (cache, key, value) => cache.set(key, value);

export const getSearchCache = (key) => searchCache.get(key);
export const setSearchCache = (key, value) => searchCache.set(key, value);

export const getPaperCache = (key) => paperCache.get(key);
export const setPaperCache = (key, value) => paperCache.set(key, value);

export const getCacheStats = () => ({
  search: searchCache.getStats(),
  paper: paperCache.getStats(),
});
