export const fetchUserInfo = async (url, cf_ticket, tgtId) => await fetch(`${url}/ezextend/service/userInfo`, {
  "headers": {
    "accept": "application/json, text/plain, */*",
    "accept-language": "en-US,en;q=0.9",
    "if-none-match": "W/\"125-2H1E7rcNcdS0KkCqPaAGFhP7Bo4\"",
    "sec-ch-ua": "\"Not?A_Brand\";v=\"99\", \"Chromium\";v=\"130\"",
    "sec-ch-ua-mobile": "?0",
    "sec-ch-ua-platform": "\"Linux\"",
    "sec-fetch-dest": "empty",
    "sec-fetch-mode": "cors",
    "sec-fetch-site": "same-origin",
    "cookie": `cf_ticket=${cf_ticket}; username=admin; tgtId=${tgtId}`,
    "Referer": `${url}/ezextend/?ticket=${cf_ticket}`,
    "Referrer-Policy": "same-origin"
  },
  "body": null,
  "method": "GET"
});
