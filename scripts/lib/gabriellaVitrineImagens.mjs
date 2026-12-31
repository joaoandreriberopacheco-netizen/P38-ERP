/**
 * Gabriella (Gabcer WooCommerce): classificar face vs ambiente e URLs em tamanho útil na vitrine.
 */

export function gabriellaFixImageUrl(url) {
  const u = String(url || '').trim();
  if (!u) return '';
  return u.replace(/-\d+x\d+(\.(jpe?g|png|webp|gif))$/i, '$1');
}

/** Nome de ficheiro típico de peça (AURA-20-A.png); exclui cenas e UUIDs do WP. */
export function gabriellaUrlLooksStudioFace(url) {
  const base = String(url || '').split('/').pop()?.toLowerCase() || '';
  if (!base) return false;
  if (/ambiente/.test(base)) return false;
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\./.test(base)) {
    return false;
  }
  return true;
}

export function gabriellaImageTipoFromUrl(url, index = 0) {
  const u = String(url || '').trim();
  if (!u) return 'face';
  if (/ambiente/i.test(u)) return 'ambiente';
  if (!gabriellaUrlLooksStudioFace(u)) return 'ambiente';
  if (index === 0) return 'principal';
  return 'face';
}

/** @param {string[]} urls */
export function buildGabriellaImagensFromUrls(urls = []) {
  return urls
    .map((raw) => String(raw || '').trim())
    .filter(Boolean)
    .map((url, i) => ({
      url: gabriellaFixImageUrl(url),
      tipo: gabriellaImageTipoFromUrl(url, i),
    }));
}

export function gabriellaPrincipalAndAmbienteFromImagens(imagens = []) {
  const principal = imagens.find((im) => im.tipo === 'principal') || imagens.find((im) => im.tipo === 'face') || imagens[0];
  const ambiente = imagens.find((im) => im.tipo === 'ambiente');
  return {
    imagem_url: principal?.url || '',
    imagem_amb_url: ambiente?.url || '',
  };
}