
const LIMS_URI = "http://3.215.53.140:8080"
const LVA_URI = 'https://lva52.tcgdigital.com'
const LVA_TYPE = "CCU" // or BI
const DEFAULT_LIMS_SESSION_ID = '1191427109713' 
const BYPASS_SESSION_ID_RETRIEVAL = true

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
    if (req.status >= 400 || req.status < 200 || /unauthorized/.test(pointSolutionUri)) {
      throw new Error(`Failed to recieve authorization. \n${req.status}\n${JSON.stringify(res ?? {}, null, 2)}`)
    }
  return `${url}${pointSolutionUri}`
}  

let lims_session_id = '';
let authLimsCookies;
let auth_url = ''

try {
  if (!BYPASS_SESSION_ID_RETRIEVAL) {
    authLimsCookies = await getAuthorizedLIMSCookies(LIMS_URI) 
    lims_session_id = await getLIMSSessionId(LIMS_URI, authLimsCookies)
  } else {
    lims_session_id = DEFAULT_LIMS_SESSION_ID
  }
  auth_url = await getLVAPointSolutionUri(LVA_URI, LVA_TYPE, lims_session_id)
} catch (e) { 
  console.log(e); 
  process.exit(1) 
}

console.log(auth_url)
