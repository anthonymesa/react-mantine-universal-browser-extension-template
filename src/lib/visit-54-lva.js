import fs from 'node:fs'

const LIMS_URI = "http://3.215.53.140:8080"
const LVA_URI = 'https://lva54.tcgdigital.com'

import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const SESSION_ID_FILE = `${__dirname}/.lva54_sessionid`

// use BI if using auth-54-lva.js
// use CCU if trying to enter the PSMode screen
const LVA_TYPE = "BI" 

const getPayload = (sessionId, type) => ({
  "userInfo": {
    "username": "new123",
    "fullName": "Install created system soumo user",
    "email": "admin@lims.com",
    "timezone": "Asia/Kolkata",
    "locale": "EN",
    "countryCode": [
      "IND",
      "DEU"
    ]
  },
  "clientInfo": {
    "name": "LIMS",
    "code": "L012"
  },
  "accessInfo": {
    "sdc": [
      {
        "name": "Batch",
        "value": "W",
        "id": "1"
      },
      {
        "name": "Sample",
        "value": "M",
        "id": "2"
      }
    ],
    "workspace": [
      {
        "isDefault": "true",
        "workspaceType": "1",
        "roleId": "1",
        "workspaceId": "10042"
      }
    ],
    "department": [
      {
        "id": "Dept #1",
        "name": "Department 1"
      },
      {
        "id": "Dept #2",
        "name": "Department 2"
      }
    ]
  },
  "solutionInfo": {
    "name": `LVA ${type}`,
    "pointsolutionId": `${type}`,
  },
  "sessionInfo": {
    "secretKey": "",
    "limsSessionId": `LVA_TCG|tcgdigital-${sessionId}`,
    "ip": "127.0.0.1"
  }
})

/**
 * Request the login page which will provide with it a session cookie that we will attach to a 
 * new login request
 */ 
const makeLIMSAuthRequest = async (lims_url) => {
  const url = `${lims_url}/labvantage/logon.jsp`
  console.log(`Creating logon request for ${url}`)
  
  return await fetch(url, {
    "headers": {
      "accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7",
      "accept-language": "en-US,en;q=0.9",
      "cache-control": "max-age=0",
      "upgrade-insecure-requests": "1"
    },
    "referrerPolicy": "strict-origin-when-cross-origin",
    "body": null,
    "method": "GET"
  })
}

const makeLIMSLoginRequest = async (lims_url, cookies) => {
  const url = `${lims_url}/labvantage/rc?command=login`
  console.log(`Sending login request to ${url}`)

  return await fetch(url, {
    "headers": {
      "accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7",
      "accept-language": "en-US,en;q=0.9",
      "cache-control": "max-age=0",
      "content-type": "application/x-www-form-urlencoded",
      "upgrade-insecure-requests": "1",
      "cookie": `rsetlist=; previouslogondatabase=LVA_TCG; ${cookies}}` ,
      "Referer": `${lims_url}/labvantage/rc?command=login`,
      "Referrer-Policy": "strict-origin-when-cross-origin"
    },
    "body": "nexturl=rc%3Fcommand%3Dpage%26page%3DSystemAdminTramline&ignorelogonurl=N&ignoreexpirywarning=false&_viewport=%7B%22embedded%22%3Afalse%2C%22vw%22%3A1116%2C%22vh%22%3A967%2C%22dw%22%3A1920%2C%22dh%22%3A1080%2C%22dpr%22%3A1%2C%22dpix%22%3A96%2C%22dpiy%22%3A96%2C%22touch%22%3Afalse%7D&username=tcgdigital&password=%7B%7C%7Dcc4b48196842b31da5943c0d6717f98f25afe1cc0cd66023b2b22dd476945143b93d24c64ef2502abac2fe21980418b7d9916ec13ec9f63825a6210e4af02870a06d3b63fc39b1e11edf83c210785755f3cebb912906521865997504b6bee169c185a573e31ee0805da51f470b9ee3c396e5ab2c4f4a3166c2ad5dac0cb72196&database=LVA_TCG&csrftoken=null",
    "method": "POST"
  })
}

const makeLVAAuthRequest = async (lva_url, payload) => {
  const url = `${lva_url}/common_auth/createToken`
  console.log(`Making authorization request to ${url}`)  

  return await fetch(url, {
    "headers": {
      'Content-Type': 'application/json'
    },
    "body": JSON.stringify(payload),
    "method": 'POST',
  })
}

const getAuthorizedLIMSCookies = async (uri) => 
  (await makeLIMSAuthRequest(uri))
    .headers.getSetCookie()
    .join('; ')

const extractSessionId = (acc, curr) => (
  acc === '' && /^connectionid=/.test(curr)
    ? /tcgdigital-([0-9]+);/.exec(curr)[0].split('-')[1].slice(0, -1)
    : acc
)

const getLIMSSessionId = async (uri, c) => 
  (await makeLIMSLoginRequest(uri, c))
    .headers.getSetCookie()
    .reduce(extractSessionId, '')

const getLVAPointSolutionUri = async (url, type, session_id) => {
  const req = await makeLVAAuthRequest(url, getPayload(session_id, type))
  const res = await req.json();
  const { pointSolutionUri } = res.data;
  return (req.status >= 400 || req.status < 200) ? '' : `${url}${pointSolutionUri}` 
}  

const closeSession = async (session_id) => await fetch("http://3.215.53.140:8080/labvantage/rc?command=requesthandler&requesthandler=com.labvantage.sapphire.admin.system.ConnectionsPropertyHandler&processedtext=Processing%20connections", {
  "headers": {
    "accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7",
    "accept-language": "en-US,en;q=0.9",
    "cache-control": "max-age=0",
    "content-type": "application/x-www-form-urlencoded",
    "upgrade-insecure-requests": "1",
    "cookie": `rsetlist=; previouslogondatabase=LVA_TCG; connectionid=LVA_TCG%7Ctcgdigital-${session_id}; JSESSIONID=HdDd5iLjIPDKfxOR91dZuttlHDhUm_I-amcs-Pt5.lv88tx1`,
    "Referer": "http://3.215.53.140:8080/labvantage/rc"
  },
  "body": `dothis=delete&connectionidlist=LVA_TCG%7Ctcgdigital-${session_id}&alertmessage=&nextpage=rc%3Fcommand%3Dpage%26page%3DLV_UserConnections%26duration%3Dweek%26connectionstatus%3Dall&csrftoken=4e4ca28ced3d78fd13470a2f1652ac81&_nav=Y&_wid=2332-7847&_viewport=&_states=%7B%22states%22%3A%5B%7B%22stateid%22%3A%2246326%22%2C%22pagename%22%3A%22SystemAdminTramline%22%2C%22title%22%3A%22System+Admin+Menu%22%7D%2C%7B%22stateid%22%3A%2246330%22%2C%22pagename%22%3A%22LV_UserConnections%22%2C%22title%22%3A%22LV_UserConnections%22%7D%5D%2C%22startState%22%3A%7B%22stateid%22%3A%2246326%22%2C%22pagename%22%3A%22SystemAdminTramline%22%2C%22title%22%3A%22System+Admin+Menu%22%7D%7D&_selectedws=%257B%2522pheeragFvqrone%2522%253A%2522%2522%252C%2522pheeragFvqroneVgrz%2522%253A-1%252C%2522pheeragZrah%2522%253A%2522%2522%252C%2522pheeragZrahVgrz%2522%253A-1%252C%2522fhozrahvgrzf%2522%253A%255B%255D%257D&_selectedwscrc=811358969`,
  "method": "POST"
});

const getAuthenticatedLVA54Link = async (lva_type) => {
  let authLimsCookies;
  let lims_session_id = '';
  let auth_url = ''

  try {
    const file_session_id = fs.existsSync(SESSION_ID_FILE)
      ? fs.readFileSync(SESSION_ID_FILE, 'utf8')
      : ''

    if (!file_session_id) {
      console.log('Generating a new session ID')
      authLimsCookies = await getAuthorizedLIMSCookies(LIMS_URI) 
      lims_session_id = await getLIMSSessionId(LIMS_URI, authLimsCookies)

      fs.writeFileSync(SESSION_ID_FILE, lims_session_id);
      console.log(`Session ID ${lims_session_id} stored in ${SESSION_ID_FILE}`)   
    } else {
      lims_session_id = file_session_id
      console.log('Using LIMS session ID', lims_session_id)
    }

    auth_url = await getLVAPointSolutionUri(LVA_URI, lva_type, lims_session_id)
    if (!!auth_url && /unauthorized/.test(auth_url)) {
      console.log(`Failed successfully with unauthorized link.`)
      console.log(`Session either doesn't exist or has timed out.`)
      console.log(`Generating a new session ID for second attempt.`)

      authLimsCookies = await getAuthorizedLIMSCookies(LIMS_URI) 
      lims_session_id = await getLIMSSessionId(LIMS_URI, authLimsCookies)

      if (!lims_session_id) {
        console.log('Second attempt failed. Something is terribly wrong.')
        process.exit(2)
      }

      fs.writeFileSync(SESSION_ID_FILE, lims_session_id);
      console.log(`Session ID ${lims_session_id} stored in ${SESSION_ID_FILE}`)   

      auth_url = await getLVAPointSolutionUri(LVA_URI, lva_type, lims_session_id)
      if (!!auth_url && /unauthorized/.test(auth_url)) {
        console.log('Second attempt failed. Something is terribly wrong.')
        process.exit(2)
      }
    }
   
    return auth_url;
  } catch (e) { 
    console.log(e); 
    process.exit(1) 
  }
}

const runDirectly = import.meta.url === `file://${process.argv[1]}`
if (runDirectly) {
  const authorized_link = await getAuthenticatedLVA54Link("CCU");
  console.log(authorized_link)
}

export { getAuthenticatedLVA54Link }
