import { URL, PAYLOAD, ERROR_BAD_CAS_RESPONSE } from './auth-54-is';
import { fetchCasLogin } from './fetchCasLogin';

export const getCasAuthorizationDetails = async () => {
  try {
    const req = await fetchCasLogin(URL, PAYLOAD);
    const res = await req.json();

    const loginSuccess = (
      res.statusCode === 200
      && res.statusMessage === 'success'
      && res?.data?.isTicketCreated === 'true'
    );

    if (!loginSuccess) {
      console.error('Recieved bad response.');
      process.exit(ERROR_BAD_CAS_RESPONSE);
    }

    const details = {
      cf_ticket: res.data.stTicket,
      tgtId: res.data.tgtId
    };

    return details;
  } catch (e) {
    console.error('Failed to retrieve CAS authorization details', e);
    return {};
  }
};
