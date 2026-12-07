/* Five Free PWA runtime. */
(function () {
  "use strict";
  var installButton=document.getElementById("installApp"),backdrop=document.getElementById("pwaInstallBackdrop");
  var closeButton=document.getElementById("pwaInstallClose"),doneButton=document.getElementById("pwaInstallDone");
  var stepsNode=document.getElementById("pwaInstallSteps"),titleNode=document.getElementById("pwaInstallTitle");
  var descNode=document.getElementById("pwaInstallDescription"),installNow=document.getElementById("pwaInstallNow");
  var deferredPrompt=null,toastTimer=null,previousFocus=null;
  function isStandalone(){return !!(window.matchMedia&&window.matchMedia("(display-mode: standalone)").matches)||navigator.standalone===true;}
  function deviceProfile(){
    var ua=navigator.userAgent||"",ios=/iPhone|iPad|iPod/i.test(ua)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
    if(ios)return{title:"在 iPhone / iPad 上添加",desc:"通过 Safari 的分享菜单，把 Five Free 放到主屏幕。",steps:["使用 Safari 打开 Five Free 网站","点击浏览器的「分享」按钮","在菜单中选择「添加到主屏幕」","确认名称为 Five Free，点击「添加」"],note:"iOS 通常需要通过 Safari 的分享菜单添加；首次联网打开后，核心学习页面可离线使用。"};
    if(/Android/i.test(ua))return{title:"在 Android 手机上安装",desc:"将学习频道作为独立应用添加到手机桌面。",steps:["使用 Chrome 打开 Five Free 网站","点击右上角「⋮」浏览器菜单","选择「安装应用」或「添加到主屏幕」","确认安装，桌面会出现 Five Free 图标"],note:"不同 Android 浏览器的菜单名称可能略有不同；建议使用最新版 Chrome。"};
    if(/Macintosh|Mac OS X/i.test(ua))return{title:"在 Mac 上添加到桌面",desc:"在电脑上以独立窗口打开 Five Free。",steps:["使用最新版 Chrome 或 Edge 打开 Five Free","点击地址栏右侧的安装图标，或打开浏览器菜单","选择「安装 Five Free」并确认","也可在新版 Safari 的「文件」菜单中选择「添加到程序坞」"],note:"安装后可从 Dock 或应用程序启动；浏览器支持情况因版本而异。"};
    if(/Windows/i.test(ua))return{title:"在 Windows 电脑上安装",desc:"将 Five Free 固定为独立桌面应用。",steps:["使用最新版 Chrome 或 Edge 打开 Five Free","点击地址栏右侧的安装图标，或打开浏览器菜单","选择「安装 Five Free」或「应用 → 安装此网站为应用」","确认安装，可从开始菜单或桌面启动"],note:"如果没有看到安装入口，请先更新浏览器，并确保使用 HTTPS 访问。"};
    return{title:"将 Five Free 添加到设备",desc:"使用支持 PWA 的现代浏览器，将本站安装为独立应用。",steps:["在 Chrome、Edge 或 Safari 中打开 Five Free","打开浏览器菜单或地址栏中的安装入口","选择「安装应用」或「添加到主屏幕」","确认后即可从桌面或应用列表启动"],note:"不同设备和浏览器的菜单名称可能不同；建议使用最新版浏览器。"};
  }
  function notify(message){
    var toast=document.getElementById("pwaToast");
    if(!toast){toast=document.createElement("div");toast.id="pwaToast";toast.className="pwa-toast";toast.setAttribute("role","status");toast.setAttribute("aria-live","polite");document.body.appendChild(toast);}
    toast.textContent=message;toast.classList.add("is-visible");window.clearTimeout(toastTimer);
    toastTimer=window.setTimeout(function(){toast.classList.remove("is-visible");},3200);
  }
  function closeGuide(){if(!backdrop)return;backdrop.classList.add("hidden");backdrop.setAttribute("aria-hidden","true");if(previousFocus&&previousFocus.focus)previousFocus.focus();}
  function openGuide(){
    if(!backdrop||!stepsNode)return;var profile=deviceProfile();previousFocus=document.activeElement;
    titleNode.textContent=profile.title;descNode.textContent=profile.desc;
    stepsNode.innerHTML="<ol class=\"pwa-step-list\">"+profile.steps.map(function(step,index){return"<li><span class=\"pwa-step-index\">"+(index+1)+"</span><span class=\"pwa-step-copy\">"+step+"</span></li>";}).join("")+"</ol>";
    var note=backdrop.querySelector(".pwa-dialog-note");if(note)note.textContent=profile.note;
    if(installNow)installNow.hidden=!deferredPrompt;backdrop.classList.remove("hidden");backdrop.setAttribute("aria-hidden","false");if(closeButton)closeButton.focus();
  }
  async function promptInstall(){
    if(!deferredPrompt){openGuide();return;}var promptEvent=deferredPrompt;deferredPrompt=null;
    try{await promptEvent.prompt();var choice=await promptEvent.userChoice;if(choice&&choice.outcome==="accepted")notify("已开始安装 Five Free。");else notify("可以稍后通过浏览器菜单安装 Five Free。");}
    catch(error){openGuide();}if(installNow)installNow.hidden=true;
  }
  if(installButton){if(isStandalone())installButton.hidden=true;installButton.addEventListener("click",function(){if(deferredPrompt)promptInstall();else openGuide();});}
  if(closeButton)closeButton.addEventListener("click",closeGuide);if(doneButton)doneButton.addEventListener("click",closeGuide);
  if(backdrop)backdrop.addEventListener("click",function(event){if(event.target===backdrop)closeGuide();});
  document.addEventListener("keydown",function(event){if(event.key==="Escape"&&backdrop&&!backdrop.classList.contains("hidden"))closeGuide();});
  if(installNow)installNow.addEventListener("click",promptInstall);
  window.addEventListener("beforeinstallprompt",function(event){event.preventDefault();deferredPrompt=event;if(installButton)installButton.classList.add("is-installable");if(installNow)installNow.hidden=false;});
  window.addEventListener("appinstalled",function(){deferredPrompt=null;if(installButton)installButton.hidden=true;if(backdrop)closeGuide();notify("Five Free 已安装到此设备。");});
  window.addEventListener("offline",function(){notify("当前处于离线模式，已缓存的学习内容仍可使用。");});
  window.addEventListener("online",function(){notify("网络已恢复，Five Free 已重新连接。");});
  if(!navigator.onLine)notify("当前处于离线模式，已缓存的学习内容仍可使用。");
  if("serviceWorker" in navigator){
    var hadController=!!navigator.serviceWorker.controller,refreshing=false;
    navigator.serviceWorker.addEventListener("controllerchange",function(){if(hadController&&!refreshing){refreshing=true;window.location.reload();}hadController=true;});
    navigator.serviceWorker.register("./service-worker.js",{scope:"./",updateViaCache:"none"}).then(function(registration){
      if(navigator.onLine&&registration.update)registration.update().catch(function(){});
      registration.addEventListener("updatefound",function(){var worker=registration.installing;if(!worker)return;worker.addEventListener("statechange",function(){if(worker.state==="installed"&&navigator.serviceWorker.controller)notify("Five Free 新版本已就绪，页面将自动更新。");});});
    }).catch(function(error){console.warn("Five Free offline support could not be registered:",error);});
  }
})();