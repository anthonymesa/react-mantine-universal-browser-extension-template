
import { fetchUserInfo } from './fetchUserInfo';
import { getCasAuthorizationDetails } from './getCasAuthorizationDetails';

process.env['NODE_TLS_REJECT_UNAUTHORIZED'] = 0;

export const ERROR_BAD_CAS_RESPONSE = 101;

export const PAYLOAD = { data: 'a9bhOS9/gawoDEVrP9KfXdgIi0spWEyWdTYiKLwhpXVKaRoIruyhc1MM5+uC6TvSrdMT0N0T4tQ7Dd52p6askA==' };
export const URL = 'https://mcube54.tcgdigital.com';

(async () => {
  const { cf_ticket, tgtId } = await getCasAuthorizationDetails();
})();

export async function auth54is() {
  try {
    const req = await fetchUserInfo(URL, cf_ticket, tgtId);
    const setCookieEntries = req.headers.getSetCookie();
    // should only be one entry but robustly handle many
    let auth_token;
    while (setCookieEntries.length > 0) {
      const entry = setCookieEntries.pop();
      let regexp = /auth_token=([\w-]*);/;
      const resp = regexp.exec(entry);
      if (resp) {
        auth_token = resp[1];
        break;
      }
    }
    console.log(`document.cookie='auth_token=${auth_token}';document.cookie='cf_ticket=${cf_ticket}';`)
  } catch (e) {
    console.error(e);
    process.exit(12);
  }
} 


