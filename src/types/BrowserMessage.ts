


export default interface BrowserMessage {
  type: BackendMsg;
  targetUrl: string;
  auth: AuthDetails;
  postLoginUrl: string;
  cookieKeys: [];
  authMethod: AuthMethod;
};

function isObject(x: unknown): x is Record<string, any> {
  return !!x && typeof x === 'object' && !Array.isArray(x) && Object.keys(x).every((key) => typeof key === 'string');
}

function hasProperty(x: Record<string, any>, key: string, validator: (v: any) => boolean) {
  return key in x && validator(x[key]);
} 

export function isBrowserMessage(x: unknown): x is BrowserMessage {
  if (!isObject(x)) return false;   
  return (
       hasProperty(x, 'targetUrl', (v: any) => typeof v === 'string')
    && hasProperty(x, 'postLoginUrl', (v: any) => typeof v === 'string')
  );
} 
