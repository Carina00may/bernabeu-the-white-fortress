const n=document.querySelector("#loadStatus");async function a(t){n.textContent=t,await new Promise(e=>requestAnimationFrame(()=>requestAnimationFrame(()=>e())))}export{a as p};
