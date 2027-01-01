// Registration also expires the legacy cookie. Header order is not guaranteed.
export function responseCookies(response) {
  return response.headers.getSetCookie()
    .map((value) => value.split(";")[0])
    .filter((pair) => !pair.endsWith("="))
    .join("; ");
}
