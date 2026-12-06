import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
const read=p=>fs.readFileSync(p,"utf8");
const elements=new Map();
function el(id){if(!elements.has(id))elements.set(id,{innerHTML:"",style:{},dataset:{},classList:{add(){},remove(){},toggle(){},contains(){return false}},setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]},addEventListener(){},focus(){}});return elements.get(id)}
const events={},window={addEventListener(k,v){events[k]=v},scrollTo(){}},location={hash:"",href:"https://example.test/"},document={body:el("body"),getElementById:el,querySelector:()=>el("sidebar"),querySelectorAll:()=>[],addEventListener(){},activeElement:{tagName:"BODY"}};
const sandbox={window,document,location,localStorage:{getItem(){return null},setItem(){}},console,navigator:{}};
for(const p of ["assets/js/manual.js","experience-index.js","assets/js/portal-v2.js","assets/js/site.js"])vm.runInNewContext(read(p),sandbox,{filename:p});
assert.ok(el("view").innerHTML.includes("专业名词学习")&&el("view").innerHTML.includes("经验与实践"));
assert.equal(el("fiveNavPortal")["aria-current"],"page");
function route(h){location.hash=h;events.hashchange();return el("view").innerHTML}
assert.match(route("#/experience"),/实战与治理/);assert.ok(!el("view").innerHTML.includes("five-crumb"));
const practice=route("#/experience/practice");assert.equal((practice.match(/href="#\/experience\/(?:18|19|2[0-7])"/g)||[]).length,10);
assert.match(practice,/Changes 2/);assert.ok(!practice.includes("five-crumb"));assert.match(practice,/href="#\/experience"/);assert.equal(el("fiveNavExperience")["aria-current"],"page");
assert.match(route("#/experience/18"),/六套标准操作流程/);assert.match(el("view").innerHTML,/five-article-header/);assert.match(el("view").innerHTML,/href="#\/experience\/practice"/);assert.match(el("view").innerHTML,/five-return-link/);assert.ok(!el("view").innerHTML.includes("five-crumb"));assert.equal(el("fiveNavExperience")["aria-current"],"page");
assert.ok(!el("view").innerHTML.includes('data-go="17"'));
assert.match(route("#/27"),/CRLF/);assert.match(el("view").innerHTML,/返回实战与治理/);assert.ok(!el("view").innerHTML.includes('data-go="home"'));
assert.match(route("#/17"),/chapter-head/);assert.ok(!el("view").innerHTML.includes('data-go="18"'));
window.FIVE_PUBLIC_EXPERIENCES=[{id:"METHOD-9999",title:"合成方法 <script>",category:"methods",date:"2026-12-06",summary:"测试"}];
assert.match(route("#/experience/methods"),/METHOD-9999\.html/);
assert.ok(!el("view").innerHTML.includes("<script>"));
assert.ok(!route("#/experience/cases").includes("METHOD-9999.html"));
assert.match(route("#/home"),/pc-home-hero/);assert.ok(!/data-go="(?:18|19|2[0-7])"/.test(el("view").innerHTML));assert.ok(!el("chapterNav").innerHTML.includes("实战与治理"));assert.equal(el("progressCount").textContent,"0 / 17");
assert.match(route("#/1"),/chapter-head/);assert.ok(!el("view").innerHTML.includes('class="breadcrumbs"'));assert.ok(el("view").innerHTML.includes('data-go="home"'));
window.GithubFlashcards={mount(root){root.innerHTML="FLASHCARDS"}};
assert.equal(route("#/words"),"FLASHCARDS");
assert.match(route("#/portal"),/学习知识/);
assert.match(route("#/%"),/学习知识/);
const manifestPath="governance/site-publications.json",saved=read(manifestPath),config=JSON.parse(saved),id="METHOD-9999",file="experience/methods/"+id+".md";
assert.ok(!fs.existsSync(file));
function cmd(p){return spawnSync(process.execPath,["scripts/"+p],{encoding:"utf8"})}
function pass(p){const r=cmd(p);assert.equal(r.status,0,r.stderr||r.stdout)}
try{
 const draft="---\ncase_id: METHOD-9999\nrepository_review: approved\nredaction_review: approved\nwebsite_review: not_requested\nreviewed_on: 2026-12-06\n---\n# 合成方法：门户权限测试\n\n> 纯合成测试，无真实项目标识。\n\n正文只用于测试双重发布批准、索引排除、详情安全转义和方法频道分类，不包含任何实际机构、真实业务信息或生产配置。<script>unsafe</script>\n";
 fs.writeFileSync(file,draft);
 pass("check-public-experience.mjs");pass("build-pages.mjs");pass("check-pages-bundle.mjs");
 assert.ok(!read("dist/experience-index.js").includes(id));assert.ok(!fs.existsSync("dist/experience/"+id+".html"));
 for(const approved of config.published_method_ids??[]){assert.ok(read("dist/experience-index.js").includes(approved));assert.ok(fs.existsSync("dist/experience/"+approved+".html"));}
 fs.writeFileSync(manifestPath,JSON.stringify({...config,published_method_ids:[...(config.published_method_ids??[]),id]}));
 assert.notEqual(cmd("check-public-experience.mjs").status,0);assert.notEqual(cmd("build-pages.mjs").status,0);
 fs.writeFileSync(file,draft.replace("website_review: not_requested","website_review: approved"));
 pass("check-public-experience.mjs");pass("build-pages.mjs");pass("check-pages-bundle.mjs");
 assert.ok(read("dist/experience-index.js").includes(id));
 const detail=read("dist/experience/"+id+".html");assert.ok(detail.includes("&lt;script&gt;unsafe&lt;/script&gt;"));assert.ok(!detail.includes("<script>unsafe</script>"));assert.ok(detail.includes("#/experience"));assert.ok(!detail.includes("five-crumb")&&detail.includes("five-return-link")&&detail.includes("#/experience/methods")&&detail.includes("five-editorial-page")&&detail.includes("reading-v3.js"));assert.equal((detail.match(/<h1>/g)||[]).length,1);
}finally{fs.writeFileSync(manifestPath,saved);fs.rmSync(file,{force:true});pass("check-public-experience.mjs");pass("build-pages.mjs");pass("check-pages-bundle.mjs")}
console.log("PASS: portal routes, existing learning links, method publication dual gate, escaping and generated index");
