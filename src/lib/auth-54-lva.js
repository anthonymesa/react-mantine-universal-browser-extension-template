import { getAuthenticatedLVA54Link } from "./visit-54-lva.js"

const fetchLVACookies = async (lva_url) => {
  const url = lva_url 
  console.log(`Fetching lva login at ${url}`)

  return await fetch(url, {
    redirect: "manual",
    "headers": {
      "accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7",
      "accept-language": "en-US,en;q=0.9",
      "cache-control": "no-cache",
      "pragma": "no-cache",
      "sec-ch-ua": "\"Microsoft Edge\";v=\"143\", \"Chromium\";v=\"143\", \"Not A(Brand\";v=\"24\"",
      "sec-ch-ua-mobile": "?0",
      "sec-ch-ua-platform": "\"Windows\"",
      "sec-fetch-dest": "document",
      "sec-fetch-mode": "navigate",
      "sec-fetch-site": "none",
      "sec-fetch-user": "?1",
      "upgrade-insecure-requests": "1"
    },
    "body": null,
    "method": "GET"
  })
}

const getLVACookies = async (url) => 
  (await fetchLVACookies(url))
    .headers.getSetCookie()
    .map(e => (
      `document.cookie='${e.split(';')[0]}'`
    )).join(';')
 
let auth_url = ''
let lva_cookies = '';

const getCookies = async () => {
  try {
    auth_url = await getAuthenticatedLVA54Link("BI");
    lva_cookies = await getLVACookies(auth_url) 
  } catch (e) { 
    console.log(e); 
    return null 
  }
}

const runDirectly = import.meta.url === `file://${process.argv[1]}`
if (runDirectly) {
  const authorized_link = await getCookies();
  if (authorized_link) {
    console.log(authorized_link)
  }
}

export { getCookies }