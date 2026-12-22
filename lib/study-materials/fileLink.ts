/** Study files sit in private storage, so what is saved is a link to our server, which signs a short-lived one. */
export const studyMaterialFileUrl = (slug: string) => `/api/study-materials/${encodeURIComponent(slug)}/file`;

export const studyMaterialDownloadUrl = (fileUrl: string) =>
  fileUrl.startsWith('/api/study-materials/') ? `${fileUrl}?download=1` : fileUrl;

/** The earlier upload form saved public addresses, which a private bucket does not serve. */
export const isBrokenStorageLink = (url: string) => url.includes('/storage/v1/object/public/documents/');

/** Where the upload form keeps files. The server signs nothing outside it for study material. */
export const isStudyFilePath = (path: unknown): path is string =>
  typeof path === 'string' && path.startsWith('study-materials/') && !path.includes('..');
