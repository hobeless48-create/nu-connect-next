const {createRemoteJWKSet,jwtVerify}=require('jose')
const {CryptoProvider}=require('@azure/msal-node')
const {randomUUID}=require('node:crypto')
const tenant='bf1eb3f8-19d2-409d-b0c5-4e80c943fd52'
const authority='https://login.microsoftonline.com/'+tenant
const issuer=authority+'/v2.0'
const keys=createRemoteJWKSet(new URL(authority+'/discovery/v2.0/keys'))
const {NU_CLIENT_ID:clientId,NU_CLIENT_SECRET:clientSecret,NU_ORIGIN:origin='http://localhost:5173'}=process.env
const redirect_uri=new URL('/auth/callback',origin).href
const configured=!!(clientId&&clientSecret)
async function begin(state){
 const {challenge,verifier}=await new CryptoProvider().generatePkceCodes()
 const nonce=randomUUID()
 const params=new URLSearchParams({client_id:clientId,response_type:'code',redirect_uri,scope:'openid profile email',state,nonce,code_challenge:challenge,code_challenge_method:'S256',prompt:'select_account'})
 return {nonce,verifier,url:authority+'/oauth2/v2.0/authorize?'+params}
}
async function verify(token,nonce,key=keys){
 const {payload:p}=await jwtVerify(token,key,{issuer,audience:clientId,algorithms:['RS256'],requiredClaims:['exp','iat','sub','oid','nonce','tid']})
 if(!nonce||p.nonce!==nonce||p.tid!==tenant||!p.oid)throw Error('invalid identity')
 const address=p.preferred_username
 if(typeof address!=='string'||!/^\S+@nu\.ac\.th$/i.test(address)||address.includes('#EXT#')||p.acct===1||p.acct==='1')return null
 return {uid:p.oid,name:p.name||address}
}
async function finish(code,p){
 const response=await fetch(authority+'/oauth2/v2.0/token',{method:'POST',body:new URLSearchParams({client_id:clientId,client_secret:clientSecret,grant_type:'authorization_code',redirect_uri,code,code_verifier:p.verifier}),signal:AbortSignal.timeout(12000)})
 if(!response.ok)throw Error('token exchange failed')
 return verify((await response.json()).id_token,p.nonce)
}
module.exports={begin,finish,verify,configured,origin,issuer,tenant}
