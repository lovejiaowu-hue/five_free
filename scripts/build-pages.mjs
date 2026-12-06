import fs from "node:fs";
import path from "node:path";

const dist="dist";
const fail=m=>{throw Error("Pages publication denied: "+m);};
const manifest=JSON.parse(fs.readFileSync("governance/site-publications.json","utf8"));
if(manifest.schema_version!==1 || !Array.isArray(manifest.published_case_ids))
 fail("Invalid site allowlist");
const methods=manifest.published_method_ids??[];
if(!Array.isArray(methods)||methods.some(x=>!/^METHOD-\d{4}$/.test(x)))fail("Invalid method allowlist");
const ids=[...manifest.published_case_ids,...methods];
if(new Set(ids).size!==ids.length || manifest.published_case_ids.some(x=>!/^CASE-\d{4}$/.test(x)))
 fail("Invalid or duplicate case id");
function copy(src) {
 if(fs.lstatSync(src).isSymbolicLink() || !fs.statSync(src).isFile())fail("Non-file asset: "+src);
 fs.mkdirSync(path.dirname(path.join(dist,src)),{recursive:true});
 fs.copyFileSync(src,path.join(dist,src));
}
function walk(dir) {
 for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
  const file=dir+"/"+entry.name;
  if(entry.isSymbolicLink())fail("Asset symlink forbidden: "+file);
  if(entry.isDirectory()){
   if(!["assets/css","assets/js","assets/icons","assets/icons/lucide"].includes(file))
    fail("Unknown asset directory: "+file);
   walk(file);
  } else if(entry.isFile()){
   const ok=/^assets\/css\/[\w-]+\.css$/.test(file) ||
    /^assets\/js\/[\w-]+\.js$/.test(file) ||
    /^assets\/icons\/lucide\/[\w-]+\.svg$/.test(file) ||
    file==="assets/icons/lucide/LICENSE";
   if(!ok)fail("Unapproved asset: "+file);
   copy(file);
  } else fail("Unsupported asset: "+file);
 }
}
function reviewed(source,id) {
 const m=source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
 if(!m)fail("Review metadata missing: "+id);
 const fields={};
 for(const line of m[1].split(/\r?\n/)){
  const kv=line.match(/^([a-z_]+):\s*(.*?)\s*$/);
  if(!kv || Object.hasOwn(fields,kv[1]))fail("Malformed metadata: "+id);
  fields[kv[1]]=kv[2];
 }
 if(fields.case_id!==id || fields.repository_review!=="approved" ||
    fields.redaction_review!=="approved" || fields.website_review!=="approved" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(fields.reviewed_on||""))
  fail("Site approval not confirmed: "+id);
 if(fields.category&&!["methods","cases","tools"].includes(fields.category))fail("Invalid category: "+id);
 return {body:m[2],date:fields.reviewed_on,category:fields.category||(id.startsWith("METHOD-")?"methods":"cases")};
}
const escape=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;")
 .replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
function inline(s) {
 return escape(s).replace(/\*\*([^*]+)\*\*/g,"<strong>$1</strong>").replace(/`([^`]+)`/g,"<code>$1</code>").replace(/\[([^\]]+)\]\(([^)]+)\)/g,(_,label,target)=>{
  const id=target.match(/^(CASE|METHOD)-\d{4}\.md$/);
  if(id&&ids.includes(target.slice(0,-3)))return '<a href="'+target.slice(0,-3)+'.html">'+label+'</a>';
  return label;
 });
}
function paragraphs(body) {
 const lines=body.replace(/\r/g,"").split("\n"),out=[];
 let i=0;
 const fence=/^```/;
 const cells=line=>line.trim().replace(/^\||\|$/g,"").split("|").map(x=>x.trim());
 while(i<lines.length){
  const line=lines[i].trim();
  if(!line){i++;continue;}
  if(fence.test(line)){const code=[];i++;while(i<lines.length&&!fence.test(lines[i].trim()))code.push(lines[i++]);if(i<lines.length)i++;out.push("<pre><code>"+escape(code.join("\n"))+"</code></pre>");continue;}
  const h=line.match(/^(#{1,4})\s+(.+)$/);if(h){out.push("<h"+h[1].length+">"+inline(h[2])+"</h"+h[1].length+">");i++;continue;}
  if(line.startsWith("|")&&i+1<lines.length&&/^\|\s*:?-{3,}/.test(lines[i+1].trim())){const columns=cells(line),rows=[];i+=2;while(i<lines.length&&lines[i].trim().startsWith("|"))rows.push(cells(lines[i++]));out.push('<div class="table-scroll"><table><thead><tr>'+columns.map(c=>"<th>"+inline(c)+"</th>").join("")+"</tr></thead><tbody>"+rows.map(r=>"<tr>"+columns.map((c,j)=>"<td>"+inline(r[j]||"")+"</td>").join("")+"</tr>").join("")+"</tbody></table></div>");continue;}
  const list=line.match(/^([-*]|\d+[.)])\s+(.+)$/);if(list){const ordered=/^\d/.test(list[1]),rx=ordered?/^\d+[.)]\s+(.+)$/:/^[-*]\s+(.+)$/,items=[];while(i<lines.length){const item=lines[i].trim().match(rx);if(!item)break;items.push("<li>"+inline(item[1])+"</li>");i++;}const tag=ordered?"ol":"ul";out.push("<"+tag+">"+items.join("")+"</"+tag+">");continue;}
  if(line.startsWith(">")){out.push("<blockquote>"+inline(line.replace(/^>\s*/,""))+"</blockquote>");i++;continue;}
  out.push("<p>"+inline(line)+"</p>");i++;
 }
 return out.join("\n");
}
function html(id,body,date,category) {
 const heading=body.match(/^#\s+(.+)$/m);if(!heading)fail("Case has no title: "+id);
 const title=escape(heading[1]),label={methods:"方法论",cases:"实战复盘",tools:"工具经验"}[category];
 const crumb='<nav class="five-crumb" aria-label="面包屑导航"><ol><li><a href="../index.html#/portal"><img src="../assets/icons/lucide/layout-dashboard.svg" alt="">首页</a></li><li><img src="../assets/icons/lucide/chevron-right.svg" alt=""><a href="../index.html#/experience">经验频道</a></li><li><img src="../assets/icons/lucide/chevron-right.svg" alt=""><a href="../index.html#/experience/'+category+'">'+label+'</a></li><li><img src="../assets/icons/lucide/chevron-right.svg" alt=""><span aria-current="page">'+title+'</span></li></ol></nav>';
 return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+title+' · Five Free</title><link rel="icon" href="../assets/icons/lucide/book-open.svg" type="image/svg+xml"><link rel="stylesheet" href="../assets/css/site.css"><link rel="stylesheet" href="../assets/css/experience-v3.css"><link rel="stylesheet" href="../assets/css/portal-v2.css"></head><body class="five-static-reader"><script>try{if(localStorage.getItem("github-guide-theme")==="dark")document.body.classList.add("dark")}catch(e){}</script><header class="five-reading-top"><a class="five-reading-brand" href="../index.html#/portal"><span><img src="../assets/icons/lucide/book-open.svg" alt=""></span>Five <b>Free</b></a><nav aria-label="频道导航"><a href="../index.html#/portal">首页</a><a href="../index.html#/words">专业学习</a><a aria-current="page" href="../index.html#/experience">经验频道</a></nav></header><main class="five-detail five-editorial-page" id="main" data-experience-reader="method">'+crumb+'<header class="five-article-header"><div class="chapter-label">EXPERIENCE / '+escape(id)+' · '+label+'</div><h1>'+title+'</h1><p class="chapter-sub">授权脱敏的通用经验 · 审核日期 '+escape(date)+'</p><div class="five-detail-actions"><a href="../index.html#/experience/'+category+'">返回'+label+' →</a><a href="../index.html#/experience">全部经验</a></div></header><article class="article">'+paragraphs(body.replace(/^#\s+.+$/m,""))+'</article><footer class="five-reader-end"><span>FIVE FREE / 知识与实践</span><a href="../index.html#/experience/'+category+'">返回'+label+' →</a></footer></main><script src="../assets/js/reading-v3.js"></script><script>window.GithubReadingExperience.mount(document.getElementById("main"));</script></body></html>\n';
}
fs.rmSync(dist,{recursive:true,force:true});
fs.mkdirSync(dist,{recursive:true});
copy("index.html");
walk("assets");
const index=[];
for(const id of ids){
 const file="experience/"+(id.startsWith("METHOD-")?"methods/":"cases/")+id+".md";
 if(!fs.existsSync(file))fail("Listed case file is missing: "+id);
 const {body,date,category}=reviewed(fs.readFileSync(file,"utf8"),id);
 const title=body.match(/^#\s+(.+)$/m)?.[1];if(!title)fail("Missing title: "+id);
 const summary=(body.match(/^>\s*(.+)$/m)?.[1]||"阅读完整经验").replace(/\*\*/g,"").slice(0,160);
 index.push({id,title,date,category,summary});
 const output=path.join(dist,"experience",id+".html");
 fs.mkdirSync(path.dirname(output),{recursive:true});
 fs.writeFileSync(output,html(id,body,date,category),"utf8");
}
fs.writeFileSync(path.join(dist,"experience-index.js"),"window.FIVE_PUBLIC_EXPERIENCES="+JSON.stringify(index).replace(/</g,"\\u003c")+";\n","utf8");
console.log("PASS: isolated Pages site bundle; "+ids.length+" approved experience page(s)");
