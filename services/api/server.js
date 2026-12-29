import express from "express";
import helmet from "helmet";
import cors from "cors";
import pg from "pg";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { randomBytes, createHash } from "node:crypto";
import { z } from "zod";
const {Pool}=pg, app=express();
app.disable("x-powered-by"); app.use(helmet());
app.use(cors({origin:(process.env.CORS_ORIGINS||"https://cloud-telecom-otpprovider.vercel.app,https://cloud-telecom-git-main-otpprovider.vercel.app").split(",").map(v=>v.trim()).filter(Boolean)}));
app.use(express.json({limit:"32kb"}));
app.use((req,_res,next)=>{if(req.url.startsWith("/api/"))req.url=req.url.slice(4);next()});
const pool=process.env.DATABASE_URL?new Pool({connectionString:process.env.DATABASE_URL,ssl:process.env.NODE_ENV==="production"?{rejectUnauthorized:false}:undefined,max:5}):null;
const secret=process.env.JWT_SECRET, key=secret?new TextEncoder().encode(secret):null;
const sha=v=>createHash("sha256").update(v).digest("hex");
const random=(n=32)=>randomBytes(n).toString("base64url");
const ready=(req,res,next)=>{if(!pool||!key)return res.status(503).json({error:"service_not_configured"});next()};
async function sign(payload){return new SignJWT(payload).setProtectedHeader({alg:"HS256"}).setIssuedAt().setExpirationTime("12h").sign(key)}
async function auth(req,res,next){try{const raw=(req.headers.authorization||"").replace(/^Bearer\\s+/i,"");if(!raw)return res.status(401).json({error:"unauthorized"});const {payload}=await jwtVerify(raw,key);req.actor=payload;next()}catch{return res.status(401).json({error:"invalid_token"})}}
app.get("/health",(_req,res)=>res.json({ok:true,service:"cloud-telecom-api",version:"0.1.0",databaseConfigured:!!pool,simAudioBridge:"not-certified",productionCallsEnabled:false}));
app.post("/v1/bootstrap/admin",ready,async(req,res)=>{const b=z.object({email:z.string().email(),password:z.string().min(14),bootstrapKey:z.string().min(24)}).safeParse(req.body);if(!b.success)return res.status(400).json({error:"invalid_input"});if(!process.env.BOOTSTRAP_KEY||b.data.bootstrapKey!==process.env.BOOTSTRAP_KEY)return res.status(403).json({error:"forbidden"});const c=await pool.query("select count(*)::int n from users where role='super_admin'");if(c.rows[0].n)return res.status(409).json({error:"bootstrap_closed"});const hash=await bcrypt.hash(b.data.password,12);const q=await pool.query("insert into users(email,full_name,password_hash,role,status) values($1,'Platform Administrator',$2,'super_admin','active') returning id,email,role",[b.data.email.toLowerCase(),hash]);return res.status(201).json({token:await sign({sub:q.rows[0].id,role:"super_admin"}),user:q.rows[0]})});
app.post("/v1/auth/login",ready,async(req,res)=>{const b=z.object({companyId:z.string().min(6),email:z.string().email(),password:z.string().min(1)}).safeParse(req.body);if(!b.success)return res.status(400).json({error:"invalid_input"});const q=await pool.query("select u.id,u.email,u.password_hash,u.role,u.status,u.organization_id,o.company_code from users u left join organizations o on o.id=u.organization_id where lower(u.email)=lower($1)",[b.data.email]);const u=q.rows[0];if(!u||u.company_code!==b.data.companyId.toUpperCase()||u.status!=="active"||!u.password_hash||!(await bcrypt.compare(b.data.password,u.password_hash)))return res.status(401).json({error:"invalid_credentials"});res.json({token:await sign({sub:u.id,org:u.organization_id,role:u.role,email:u.email}),user:{id:u.id,email:u.email,role:u.role,companyId:u.company_code}})});
app.post("/v1/companies",ready,auth,async(req,res)=>{if(req.actor.role!=="super_admin")return res.status(403).json({error:"forbidden"});const b=z.object({name:z.string().min(2).max(120),countryCode:z.string().length(2).optional(),adminEmail:z.string().email(),adminName:z.string().min(2),adminPassword:z.string().min(14)}).safeParse(req.body);if(!b.success)return res.status(400).json({error:"invalid_input"});const c=await pool.connect();try{await c.query("begin");const o=(await c.query("insert into organizations(name,country_code,status) values($1,$2,'active') returning id,company_code,name",[b.data.name,b.data.countryCode?.toUpperCase()||null])).rows[0];const ph=await bcrypt.hash(b.data.adminPassword,12);const u=(await c.query("insert into users(organization_id,email,full_name,password_hash,role,status) values($1,$2,$3,$4,'company_admin','active') returning id,email,role",[o.id,b.data.adminEmail.toLowerCase(),b.data.adminName,ph])).rows[0];const code=random(18);await c.query("insert into pairing_codes(organization_id,code_hash,expires_at) values($1,$2,now()+interval '30 minutes')",[o.id,sha(code)]);await c.query("insert into audit_logs(organization_id,actor_user_id,action,target_type,target_id) values($1,$2,'company.created','organization',$3)",[o.id,req.actor.sub,o.id]);await c.query("commit");res.status(201).json({company:{id:o.id,companyId:o.company_code,name:o.name},admin:u,gatewayPairingCode:code,pairingExpiresInSeconds:1800})}catch(e){await c.query("rollback");res.status(400).json({error:e.code==="23505"?"email_already_exists":"company_creation_failed"})}finally{c.release()}});
app.post("/v1/gateways/pair",ready,async(req,res)=>{const b=z.object({companyId:z.string().min(6),pairingCode:z.string().min(12),deviceLabel:z.string().min(2).max(80),appInstanceId:z.string().min(8).max(120)}).safeParse(req.body);if(!b.success)return res.status(400).json({error:"invalid_input"});const c=await pool.connect();try{await c.query("begin");const o=(await c.query("select id from organizations where company_code=$1 and status='active'",[b.data.companyId.toUpperCase()])).rows[0];if(!o){await c.query("rollback");return res.status(404).json({error:"company_not_found"})}const p=await c.query("select id from pairing_codes where organization_id=$1 and code_hash=$2 and used_at is null and expires_at>now() for update",[o.id,sha(b.data.pairingCode)]);if(!p.rowCount){await c.query("rollback");return res.status(401).json({error:"pairing_code_invalid_or_expired"})}const g=(await c.query("insert into gateways(organization_id,device_label,app_instance_id,paired_at,status) values($1,$2,$3,now(),'online') returning id",[o.id,b.data.deviceLabel,b.data.appInstanceId])).rows[0];await c.query("update pairing_codes set used_at=now() where id=$1",[p.rows[0].id]);const deviceToken=random();await c.query("insert into device_tokens(gateway_id,token_hash) values($1,$2)",[g.id,sha(deviceToken)]);await c.query("commit");res.status(201).json({gatewayId:g.id,deviceToken,companyId:b.data.companyId.toUpperCase(),audioBridgeStatus:"unavailable",message:"Paired for device management only; cellular audio bridge is not certified."})}catch{await c.query("rollback");res.status(500).json({error:"pairing_failed"})}finally{c.release()}});
app.get("/v1/me",ready,auth,(req,res)=>res.json({id:req.actor.sub,role:req.actor.role,companyId:req.actor.org||null}));
app.get("/v1/companies",ready,auth,async(req,res)=>{if(req.actor.role!=="super_admin")return res.status(403).json({error:"forbidden"});const q=await pool.query("select o.id,o.company_code,o.name,o.country_code,o.status,o.created_at,(select count(*) from users u where u.organization_id=o.id) users_count,(select count(*) from gateways g where g.organization_id=o.id) gateways_count from organizations o order by o.created_at desc limit 100");res.json({companies:q.rows})});

app.post("/v1/gateways/heartbeat",ready,async(req,res)=>{
  const token=(req.headers.authorization||"").replace(/^Bearer\\s+/i,"");
  if(!token)return res.status(401).json({error:"device_token_required"});
  const q=await pool.query("select g.id,g.organization_id,g.audio_bridge_status from device_tokens d join gateways g on g.id=d.gateway_id where d.token_hash=$1 and d.revoked_at is null",[sha(token)]);
  if(!q.rowCount)return res.status(401).json({error:"invalid_device_token"});
  const g=q.rows[0];
  await pool.query("update gateways set last_seen_at=now(),status='online' where id=$1",[g.id]);
  res.json({ok:true,gatewayId:g.id,companyId:g.organization_id,audioBridgeStatus:g.audio_bridge_status,productionCallsEnabled:g.audio_bridge_status==='certified'});
});
app.get("/v1/agents",ready,auth,async(req,res)=>{
  if(!req.actor.org||!["company_admin","supervisor"].includes(req.actor.role))return res.status(403).json({error:"forbidden"});
  const q=await pool.query("select id,email,full_name,role,status,created_at from users where organization_id=$1 and role in ('agent','supervisor') order by created_at desc",[req.actor.org]);
  res.json({agents:q.rows});
});
app.post("/v1/agents",ready,auth,async(req,res)=>{
  if(!req.actor.org||req.actor.role!=="company_admin")return res.status(403).json({error:"forbidden"});
  const b=z.object({email:z.string().email(),fullName:z.string().min(2).max(120),password:z.string().min(14)}).safeParse(req.body);
  if(!b.success)return res.status(400).json({error:"invalid_input"});
  try{
    const hash=await bcrypt.hash(b.data.password,12);
    const q=await pool.query("insert into users(organization_id,email,full_name,password_hash,role,status) values($1,$2,$3,$4,'agent','active') returning id,email,full_name,role,status,created_at",[req.actor.org,b.data.email.toLowerCase(),b.data.fullName,hash]);
    await pool.query("insert into audit_logs(organization_id,actor_user_id,action,target_type,target_id) values($1,$2,'agent.created','user',$3)",[req.actor.org,req.actor.sub,q.rows[0].id]);
    res.status(201).json({agent:q.rows[0]});
  }catch(e){res.status(409).json({error:e.code==="23505"?"email_already_exists":"agent_creation_failed"})}
});
app.get("/v1/company/numbers",ready,auth,async(req,res)=>{
  if(!req.actor.org)return res.status(403).json({error:"forbidden"});
  const q=await pool.query("select id,e164_number,country_code,number_type,verification_status,gateway_id,created_at from company_numbers where organization_id=$1 order by created_at desc",[req.actor.org]);
  res.json({numbers:q.rows});
});
app.post("/v1/company/numbers",ready,auth,async(req,res)=>{
  if(!req.actor.org||req.actor.role!=="company_admin")return res.status(403).json({error:"forbidden"});
  const b=z.object({e164Number:z.string().regex(/^\\+[1-9]\\d{7,14}$/),countryCode:z.string().length(2),numberType:z.enum(["mobile","landline","virtual"]).default("mobile"),gatewayId:z.string().uuid().optional()}).safeParse(req.body);
  if(!b.success)return res.status(400).json({error:"invalid_input"});
  if(b.data.gatewayId){
    const g=await pool.query("select id from gateways where id=$1 and organization_id=$2",[b.data.gatewayId,req.actor.org]);
    if(!g.rowCount)return res.status(404).json({error:"gateway_not_found"});
  }
  try{
    const q=await pool.query("insert into company_numbers(organization_id,gateway_id,e164_number,country_code,number_type) values($1,$2,$3,$4,$5) returning id,e164_number,country_code,number_type,verification_status,gateway_id",[req.actor.org,b.data.gatewayId||null,b.data.e164Number,b.data.countryCode.toUpperCase(),b.data.numberType]);
    res.status(201).json({number:q.rows[0]});
  }catch(e){res.status(409).json({error:e.code==="23505"?"number_already_exists":"number_create_failed"})}
});
app.get("/v1/calls",ready,auth,async(req,res)=>{
  if(!req.actor.org)return res.status(403).json({error:"forbidden"});
  const q=await pool.query("select id,number_id,gateway_id,agent_id,direction,status,started_at,answered_at,ended_at,end_reason,created_at from call_sessions where organization_id=$1 order by created_at desc limit 100",[req.actor.org]);
  res.json({calls:q.rows,source:"database",liveMediaConnected:false});
});

export default app;
if(process.env.VERCEL!=="1"){const port=Number(process.env.PORT||8080);app.listen(port,"0.0.0.0",()=>console.log("Cloud Telecom API listening on "+port));}
