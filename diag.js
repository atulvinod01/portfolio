const out=[];const show=()=>{let p=document.getElementById('diag')||Object.assign(document.createElement('pre'),{id:'diag'});p.textContent='DIAG '+JSON.stringify(out);if(document.body)document.body.prepend(p)};
document.addEventListener('securitypolicyviolation',e=>{out.push([e.violatedDirective,e.blockedURI,e.sourceFile,e.lineNumber]);show()});
addEventListener('error',e=>{out.push(['error',e.message||(e.target&&(e.target.src||e.target.href)),e.filename]);show()},true);
addEventListener('load',()=>{out.push(['globals',typeof gsap,typeof ScrollTrigger,typeof Lenis,document.documentElement.className]);show()});
