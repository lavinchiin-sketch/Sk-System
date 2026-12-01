const configuredName = import.meta.env.VITE_ORGANIZATION_NAME?.trim();

export const organization = {
  name: configuredName || 'SK Lucero',
  community: import.meta.env.VITE_COMMUNITY_NAME?.trim() || (configuredName ? configuredName : 'Barangay Lucero'),
  location: import.meta.env.VITE_ORGANIZATION_LOCATION?.trim() || (configuredName ? '' : 'Bolinao, Pangasinan'),
  mapQuery: import.meta.env.VITE_ORGANIZATION_MAP_QUERY?.trim(),
  showLuceroCensus: !configuredName,
};
