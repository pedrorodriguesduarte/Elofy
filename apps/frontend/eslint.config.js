import base from '@elofy/config/eslint/base';
import nextVitals from 'eslint-config-next/core-web-vitals';

// Desde o eslint-config-next 16.4.6, o core-web-vitals já registra o plugin
// "@typescript-eslint", que o `base` também registra (typescript-eslint). O ESLint recusa
// registrar o mesmo plugin duas vezes: tiramos só o registro repetido; as regras continuam.
const next = nextVitals.map((config) => {
  if (!config.plugins?.['@typescript-eslint']) return config;
  const { '@typescript-eslint': _repetido, ...plugins } = config.plugins;
  return { ...config, plugins };
});

export default [...base, ...next];
