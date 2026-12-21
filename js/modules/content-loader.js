export async function fetchHtmlModules(moduleUrls) {
  const responses = await Promise.all(moduleUrls.map((url) => fetch(url)));

  return Promise.all(responses.map(async (response, index) => {
    if (!response.ok) {
      throw new Error(`Failed to load ${moduleUrls[index]} (${response.status})`);
    }
    return response.text();
  }));
}

export async function composeTabDocument(baseUrl, listId, moduleUrls) {
  const [baseResponse, moduleHtml] = await Promise.all([
    fetch(baseUrl),
    fetchHtmlModules(moduleUrls)
  ]);

  if (!baseResponse.ok) {
    throw new Error(`Failed to load ${baseUrl} (${baseResponse.status})`);
  }

  const baseHtml = await baseResponse.text();
  const doc = new DOMParser().parseFromString(baseHtml, 'text/html');
  const list = doc.getElementById(listId);
  if (list) list.innerHTML = moduleHtml.join('\n');

  return doc;
}
