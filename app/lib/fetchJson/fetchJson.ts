export default async function fetchJson<T>(
  url: string,
  signal: AbortSignal,
): Promise<T> {
  const response = await fetch(url, { signal })
  if (!response.ok) {
    throw new Error(`Сервер повернув помилку ${response.status}.`)
  }

  return response.json() as Promise<T>
}
