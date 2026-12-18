import {knowledgeStats} from '../lib/retrieve.mjs';
export default function handler(req,res){
  res.setHeader('Cache-Control','no-store');
  res.status(200).json({googleClientId:process.env.GOOGLE_CLIENT_ID||'',teamConfigured:Boolean(process.env.GOOGLE_CLIENT_ID&&process.env.TEAM_EMAILS),providerConfigured:Boolean(process.env.AI_PROVIDER&&(process.env.AI_PROVIDER==='openai'?process.env.OPENAI_API_KEY:process.env.GEMINI_API_KEY)),provider:process.env.AI_PROVIDER||'',knowledge:knowledgeStats()});
}
