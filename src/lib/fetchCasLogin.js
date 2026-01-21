import { URL } from './auth-54-is';

export const fetchCasLogin = async (url, payload) => await fetch(`${url}/home/casLogin`, {
  headers: {
    accept: 'application/json, text/plain, */*',
    'accept-language': 'en-GB,en-US;q=0.9,en;q=0.8',
    'cache-control': 'no-cache',
    pragma: 'no-cache',
    'sec-ch-ua': '"Google Chrome";v="131", "Chromium";v="131", "Not_A Brand";v="24"',

    'sec-ch-ua-mobile': '?0',
    'sec-ch-ua-platform': '"Linux"',
    'sec-fetch-dest': 'empty',
    'sec-fetch-mode': 'cors',

    'sec-fetch-site': 'same-origin',
    cookie: 'pnctest=1; adminaccess=WyJkZXZlbG9wbWVudCIsIm1hbmFnZW1lbnQiLCJzdXBlcnZpc2lvbiIsInNjaGVkdWxpbmciXQ==; audit=admin',
    Referer: `${URL}/home`,
    'Referrer-Policy': 'same-origin',
    'Content-Type': 'application/json',
  },
  body: JSON.stringify(payload),
  method: 'POST',
});
