import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const defaults = {
  ground:"#3c9b61", seats:"#0d6847", mode:"day", capacity:35000,
  name:"Boundary Arena", grid:true, template:"classic",
  components:{stands:true,lights:true,scoreboard:true,audience:false,ball:false},
  motion:false
};
let state = structuredClone(defaults);
const views=["dashboard","designer","customize","preview","projects"];
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
let toastTimer, editorScene, previewScene;

function toast(message){
  const el=$("#toast"); el.textContent=message; el.classList.add("show");
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>el.classList.remove("show"),2400);
}
function go(view){
  views.forEach(v=>$(`#${v}View`).classList.toggle("active-view",v===view));
  $$(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.view===view));
  $("#breadcrumbCurrent").textContent=view[0].toUpperCase()+view.slice(1);
  if(view==="preview")syncPreviewLabels();
  resizeAll(); window.scrollTo(0,0);
}
$$("[data-go]").forEach(b=>b.addEventListener("click",()=>go(b.dataset.go)));
$$(".nav-item").forEach(b=>b.addEventListener("click",()=>go(b.dataset.view)));

function createStadium(containerId, preview=false){
  const container=document.getElementById(containerId);
  const scene=new THREE.Scene();
  scene.background=new THREE.Color(state.mode==="night"?0x071c20:0x9bc5cf);
  scene.fog=new THREE.Fog(scene.background,48,110);
  const camera=new THREE.PerspectiveCamera(42,1,.1,300);
  camera.position.set(23,20,27);
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.15;
  container.appendChild(renderer.domElement);
  const controls=new OrbitControls(camera,renderer.domElement);
  controls.enableDamping=true; controls.dampingFactor=.06;
  controls.minDistance=12; controls.maxDistance=75; controls.maxPolarAngle=Math.PI*.48;
  controls.target.set(0,1,0);
  scene.add(new THREE.HemisphereLight(0xe8f6ff,0x36523b,state.mode==="night"?.7:1.8));
  const sun=new THREE.DirectionalLight(0xffffff,state.mode==="night"?1.2:2.3);
  sun.position.set(-12,28,15); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); scene.add(sun);

  const scale=state.template==="modern"?1.08:state.template==="international"?1.18:1;
  const stadium=new THREE.Group(); stadium.scale.setScalar(scale); scene.add(stadium);
  const add=(geo,mat,pos,group=stadium,rot=null)=>{
    const m=new THREE.Mesh(geo,mat);m.position.set(...pos);m.castShadow=true;m.receiveShadow=true;
    if(rot)m.rotation.set(...rot);group.add(m);return m;
  };
  const mat=(color,extra={})=>new THREE.MeshStandardMaterial({color,...extra});
  add(new THREE.CylinderGeometry(17.5,18,.9,96),mat(0x263b31),[0,.1,0]);
  add(new THREE.CylinderGeometry(17.2,17.2,.25,96),mat(0xb8b6a3),[0,.82,0]);
  if(state.components.stands){
    add(new THREE.CylinderGeometry(15.7,16.2,1.15,96,1,true),mat(state.seats,{side:THREE.DoubleSide,roughness:.82}),[0,1.05,0]);
    for(let tier=0;tier<6;tier++){
      const ring=add(new THREE.TorusGeometry(15.1-tier*.72,.22,5,100),mat(tier%2?0xbecfbd:state.seats),[0,1.25+tier*.43,0]);
      ring.rotation.x=Math.PI/2;ring.scale.set(1,.68,1);
    }
  }
  const field=add(new THREE.CircleGeometry(12.7,96),mat(state.ground,{roughness:.9}),[0,1.02,0]);
  field.rotation.x=-Math.PI/2;
  for(let i=0;i<12;i++){
    const stripe=add(new THREE.RingGeometry(5.4+i*.59,5.7+i*.59,96),
      new THREE.MeshBasicMaterial({color:i%2?0x2d8b52:0x48a765,side:THREE.DoubleSide,transparent:true,opacity:.18}),[0,1.035,0]);
    stripe.rotation.x=-Math.PI/2;
  }
  const boundary=add(new THREE.TorusGeometry(12.4,.1,8,120),mat(0xf0e6c9),[0,1.08,0]);boundary.rotation.x=Math.PI/2;
  add(new THREE.BoxGeometry(1.55,.08,6.2),mat(0xcbb58b),[0,1.1,0]);
  [-2.5,2.5].forEach(z=>{
    add(new THREE.BoxGeometry(2.1,.025,.055),new THREE.MeshBasicMaterial({color:0xffffff}),[0,1.16,z]);
    [-.45,0,.45].forEach(x=>add(new THREE.CylinderGeometry(.035,.035,.55,8),mat(0xffffff),[x,1.42,z+(z>0?-.12:.12)]));
  });
  if(state.components.lights){
    [[-13,-11],[13,-11],[-13,11],[13,11]].forEach(([x,z])=>{
      add(new THREE.CylinderGeometry(.12,.2,9,8),mat(0xc8d3cc,{metalness:.65,roughness:.3}),[x,5.3,z]);
      add(new THREE.BoxGeometry(1.5,.45,.8),mat(0xe8f0d9,{emissive:state.mode==="night"?0xc9f6d2:0x223322,emissiveIntensity:state.mode==="night"?2:.1}),[x,10,z]);
      if(state.mode==="night"){const spot=new THREE.SpotLight(0xe5ffd8,110,35,Math.PI/5,.6,1.2);spot.position.set(x,9.8,z);spot.target.position.set(0,0,0);stadium.add(spot,spot.target);}
    });
  }
  if(state.components.scoreboard){
    const board=new THREE.Group();[-2,2].forEach(x=>add(new THREE.BoxGeometry(.18,3,.18),mat(0x66766c,{metalness:.4}),[x,3.5,-14.5],board));
    add(new THREE.BoxGeometry(4.8,2.3,.22),mat(0x09251c,{emissive:0x0a3a25,emissiveIntensity:1}),[0,5,-14.5],board);stadium.add(board);
  }
  if(state.components.audience && state.components.stands){
    const crowd=new THREE.Group(), colors=[0xf4d35e,0xe76f51,0xeeeeee,0x3a86ff,0x222222];
    for(let tier=0;tier<5;tier++)for(let i=0;i<160;i++){
      const a=i/160*Math.PI*2, r=14.8-tier*.72;
      const person=new THREE.Mesh(new THREE.SphereGeometry(.09,6,5),new THREE.MeshStandardMaterial({color:colors[(i+tier*3)%colors.length]}));
      person.position.set(Math.cos(a)*r,1.45+tier*.43,Math.sin(a)*r*.68);crowd.add(person);
    }stadium.add(crowd);
  }
  let ball;
  if(state.components.ball){
    ball=add(new THREE.SphereGeometry(.22,16,12),mat(0xd62828,{roughness:.35}),[0,1.45,0]);
  }
  const floor=add(new THREE.CircleGeometry(23,96),mat(state.mode==="night"?0x142a25:0x899c8c),[0,-.58,0]);floor.rotation.x=-Math.PI/2;
  const grid=new THREE.GridHelper(50,50,0x789283,0x789283);grid.position.y=-.56;grid.material.transparent=true;grid.material.opacity=.18;grid.visible=state.grid&&!preview;scene.add(grid);
  const stars=new THREE.Group();
  if(state.mode==="night")for(let i=0;i<70;i++){
    const dot=new THREE.Mesh(new THREE.SphereGeometry(.045,6,6),new THREE.MeshBasicMaterial({color:0xffffff}));
    dot.position.set((Math.random()-.5)*65,12+Math.random()*25,(Math.random()-.5)*65);stars.add(dot);
  }scene.add(stars);
  const resize=()=>{const w=container.clientWidth,h=container.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);};
  const observer=new ResizeObserver(resize);observer.observe(container);resize();
  let active=true,t=0;
  function animate(){if(!active)return;requestAnimationFrame(animate);t+=.025;if(ball&&state.motion){ball.position.x=Math.sin(t)*7;ball.position.z=Math.cos(t*1.3)*4;ball.position.y=1.5+Math.abs(Math.sin(t*2))*.8;}controls.update();renderer.render(scene,camera);}
  animate();
  return {resize,reset(){camera.position.set(23,20,27);controls.target.set(0,1,0);controls.update();},top(){camera.position.set(0,38,.01);controls.target.set(0,0,0);controls.update();},side(){camera.position.set(34,12,0);controls.target.set(0,1,0);controls.update();},dispose(){active=false;observer.disconnect();renderer.dispose();container.innerHTML="";}};
}
function initScenes(){if(!editorScene)editorScene=createStadium("stadiumCanvas");if(!previewScene)previewScene=createStadium("previewCanvas",true);}
function resizeAll(){editorScene?.resize();previewScene?.resize();}
function rebuildScenes(){editorScene?.dispose();previewScene?.dispose();editorScene=previewScene=null;initScenes();}
function syncPreviewLabels(){
  $("#previewName").textContent=state.name;
  $("#previewMeta").textContent=`${state.capacity.toLocaleString()} seats · ${state.mode==="day"?"Daylight":"Night match"} · ${state.template} template`;
  $("#statCapacity").textContent=state.capacity.toLocaleString();$("#projectCardName").textContent=state.name;
}
function syncControls(){
  $("#seatColorValue").textContent=state.seats.toUpperCase();$("#seatColor").value=state.seats;
  $("#capacityValue").textContent=state.capacity.toLocaleString();$("#capacity").value=state.capacity;
  $("#stadiumName").value=state.name;$("#customName").value=state.name;
  $("#customCapacity").value=state.capacity.toLocaleString();$("#templateSelect").value=state.template;
  $$("[data-component]").forEach(b=>{const on=!!state.components[b.dataset.component];b.textContent=on?"Remove":"Add";b.setAttribute("aria-pressed",String(on));});
  $$("[data-color], [data-ground]").forEach(b=>b.classList.toggle("active",(b.dataset.color||b.dataset.ground)===state.ground));
  $$("[data-seat]").forEach(b=>b.classList.toggle("active",b.dataset.seat===state.seats));
  $$("[data-mode]").forEach(b=>b.classList.toggle("active",b.dataset.mode===state.mode));
  $$("[data-custom-mode]").forEach(b=>b.classList.toggle("active",b.dataset.customMode===state.mode));
  syncPreviewLabels();
}
function applyState(){syncControls();rebuildScenes();}
function setGround(c){state.ground=c;applyState();}
function setSeats(c){state.seats=c;applyState();}
function setMode(m){state.mode=m;applyState();}
$$("[data-color]").forEach(b=>b.addEventListener("click",()=>setGround(b.dataset.color)));
$$("[data-ground]").forEach(b=>b.addEventListener("click",()=>setGround(b.dataset.ground)));
$$("[data-seat]").forEach(b=>b.addEventListener("click",()=>setSeats(b.dataset.seat)));
$("#seatColor").addEventListener("input",e=>setSeats(e.target.value));
$$("[data-mode]").forEach(b=>b.addEventListener("click",()=>setMode(b.dataset.mode)));
$$("[data-custom-mode]").forEach(b=>b.addEventListener("click",()=>setMode(b.dataset.customMode)));
$$("[data-component]").forEach(b=>b.addEventListener("click",()=>{
  const key=b.dataset.component;state.components[key]=!state.components[key];
  if(key==="ball"&&!state.components.ball)state.motion=false;
  applyState();toast(`${key[0].toUpperCase()+key.slice(1)} ${state.components[key]?"added":"removed"}`);
}));
$("#templateSelect").addEventListener("change",e=>{state.template=e.target.value;applyState();toast("Stadium template updated")});
$("#capacity").addEventListener("input",e=>{state.capacity=Number(e.target.value);syncControls();});
$("#stadiumName").addEventListener("input",e=>{state.name=e.target.value;syncPreviewLabels();$("#customName").value=state.name;});
$("#customName").addEventListener("input",e=>{state.name=e.target.value;$("#stadiumName").value=state.name;syncPreviewLabels();});
$("#customCapacity").addEventListener("change",e=>{state.capacity=Number(e.target.value.replaceAll(",",""));syncControls();});
$("#cameraReset").addEventListener("click",()=>editorScene?.reset());
$("#viewHome").addEventListener("click",()=>editorScene?.reset());
$("#viewTop").addEventListener("click",()=>editorScene?.top());
$("#viewSide").addEventListener("click",()=>editorScene?.side());
$("#toggleGrid").addEventListener("click",()=>{state.grid=!state.grid;rebuildScenes();toast(state.grid?"Grid enabled":"Grid hidden");});
$("#toggleMotion").addEventListener("click",()=>{if(!state.components.ball){state.components.ball=true;toast("Ball added and animation enabled");}state.motion=!state.motion;rebuildScenes();toast(state.motion?"Ball animation playing":"Ball animation paused");});
$("#previewReset").addEventListener("click",()=>previewScene?.reset());
$("#previewNight").addEventListener("click",()=>setMode(state.mode==="day"?"night":"day"));
$("#applyBtn").addEventListener("click",()=>{state.name=$("#stadiumName").value.trim()||"Untitled Stadium";applyState();toast("Stadium changes applied");});
$("#undoBtn").addEventListener("click",()=>{state={...structuredClone(defaults),components:{...defaults.components}};applyState();toast("Settings reset to defaults");});
$("#customApply").addEventListener("click",()=>{state.name=$("#customName").value.trim()||"Untitled Stadium";state.capacity=Number($("#customCapacity").value.replaceAll(",",""))||35000;applyState();toast("Customization applied");});
$("#customReset").addEventListener("click",()=>{state={...structuredClone(defaults),components:{...defaults.components}};applyState();toast("All settings restored");});
function save(){
  const data={...state,components:{...state.components},savedAt:new Date().toISOString()};
  localStorage.setItem("boundary-stadium-design",JSON.stringify(data));
  $("#saveStatus").textContent="Saved just now";$("#projectSavedAt").textContent="Last edited just now";toast("Your stadium design has been saved");
}
$("#saveBtn").addEventListener("click",save);
$("#resetBtn").addEventListener("click",()=>{if(confirm("Reset your stadium design to the original settings?"))$("#customReset").click();});
$("#helpBtn").addEventListener("click",()=>$("#helpModal").classList.add("open"));
$("#closeHelp").addEventListener("click",()=>$("#helpModal").classList.remove("open"));
$("#gotIt").addEventListener("click",()=>$("#helpModal").classList.remove("open"));
$("#helpModal").addEventListener("click",e=>{if(e.target.id==="helpModal")e.currentTarget.classList.remove("open");});
try{
  const saved=JSON.parse(localStorage.getItem("boundary-stadium-design")||"null");
  if(saved)state={...defaults,...saved,components:{...defaults.components,...(saved.components||{})}};
}catch(e){console.warn("Saved design could not be loaded",e);}
syncControls();initScenes();window.addEventListener("resize",resizeAll);
