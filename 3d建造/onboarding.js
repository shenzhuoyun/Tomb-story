(() => {
  const $ = id => document.getElementById(id);
  const dialog = $('onboarding'), art = $('onboarding-art');
  const key = 'shu-xi.workshop.tutorial.v3';
  let step, difficulty, waitingForPlan = false, timer;

  // Only draw demonstration meshes. No access to placed pieces or the save.
  function demonstrate() {
    const plan = createWorkshopPlan(difficulty);
    const paving = step === 2;
    const type = paving ? 'paving' : 'gate';
    const part = plan.item(plan.goals.findIndex(p => p.type === type));

    const view = Diorama.camera(1000,440,1.18,.68,24,617,213);
    const scene = plan.structure();
    if (!paving) scene.push(plan.mesh(plan.item(0),3));
    function layer(name) {
      const canvas = document.createElement('canvas');
      canvas.className = name;
      canvas.width = view.w;
      canvas.height = view.h;
      art.append(canvas);
      Diorama.draw(canvas.getContext('2d'),scene,view,Diorama.sunshine(scene,640));
    }
    layer('soil');
    if(difficulty==='easy'){
      const ghost=document.createElement('canvas');
      ghost.width=view.w;ghost.height=view.h;ghost.className='soil demo-target';
      greenPreviews().draw(ghost.getContext('2d'),plan,view,[part],null);
      art.append(ghost);
    }
    scene.push(plan.mesh(part,4));
    layer('built');
    const name = plan.names[type];
    const icon = document.querySelector('#catalog [aria-label="'+name+'"] canvas');
    const card = document.createElement('div');
    card.className = 'sample';
    const image = document.createElement('canvas');
    image.width = icon.width;
    image.height = icon.height;
    image.getContext('2d').drawImage(icon,0,0);
    card.append(image,name);
    art.append(card);
    const [x,y] = view.project(part.x,0,part.z);
    const mark = document.createElement('i');
    mark.className = 'drop';
    mark.style.left = x/10+'%';
    mark.style.top = y/4.4+'%';
    if(difficulty!=='easy')art.append(mark);
    {
      const ghost = document.createElement('canvas');
      ghost.width = icon.width;
      ghost.height = icon.height;
      ghost.getContext('2d').drawImage(icon,0,0);
      ghost.className = 'carry';
      ghost.style.setProperty('--x',x/10+'%');
      ghost.style.setProperty('--y',y/4.4+'%');
      art.append(ghost);
    }
  }

  function finish() {
    waitingForPlan = false;
    dialog.close();
    try { localStorage.setItem(key,'done'); } catch {}
  }
  function show() {
    const steps = [
      ['先看图纸','从图纸左侧的墓门往里走，依次是甬道、前庭、中庭和棺室。','展开图纸'],
      ['走进蜀僖王陵','点照片，在新标签页里看看墓门。看完点「回到建造」继续。','下一步'],
      ['铺设石地',difficulty==='easy'?'按住左侧「石铺地」拖到绿影上。出现「松手安放」时松开。':'在左侧构件库找到「石铺地」，按住它，拖到沙盘上再松手。','继续'],
      difficulty === 'easy'
        ? ['安放墓门','按住「门殿」，拖到入口的绿色虚影上，松手安放。','开始建造']
        : difficulty === 'medium'
          ? ['找准墓门的位置','对照图纸，把「门殿」拖到入口附近。等它自动对齐，再松手。','开始建造']
          : ['安放墓门','选好「门殿」的样式，拖到你选定的位置。这里不会自动对齐。','开始建造']
    ];
    const [title,copy,action] = steps[step];
    $('lesson').textContent = '0'+(step+1)+' / 0'+steps.length;
    $('onboarding-title').textContent = title;
    $('onboarding-copy').textContent = copy;
    $('onboarding-next').textContent = action;
    art.replaceChildren();
    art.className = step ? 'model-demo' : 'plan-demo';
    art.setAttribute('aria-hidden',String(step !== 1));
    if (step === 1) {
      art.className = 'tour-demo';
      const tour = document.createElement('a');
      tour.href = document.querySelector('nav a').href.split('?')[0]+'?from=guide&mode='+difficulty;
      tour.target = '_blank';
      tour.rel = 'noopener';
      const photo = document.createElement('img');
      photo.src = displayPhoto('../2 僖王陵/1 地下墓入口/入口近处正面图.jpg');
      photo.alt = '蜀僖王陵墓门';
      const label = document.createElement('span');
      label.textContent = '查看实景 ↗';
      tour.append(photo,label);
      art.append(tour);
    } else if (step) demonstrate();
    else {
      const paper = document.createElement('div');
      paper.className = 'folio';
      paper.append($('blueprint').querySelector('img').cloneNode(),document.createElement('i'));
      art.append(paper);
    }
    if (!dialog.open) dialog.showModal();
  }
  function start() {
    clearTimeout(timer);
    if (document.querySelector('dialog[open]')) return;
    step = 0;
    show();
  }
  $('tutorial').onclick = start;
  $('onboarding-skip').onclick = finish;
  dialog.addEventListener('cancel', finish);
  $('onboarding-next').onclick = () => {
    if (step === 0) {
      waitingForPlan = true;
      dialog.close();
      $('plans').click();
    } else if (++step < 4) show();
    else finish();
  };
  art.onclick = () => { if (!step) $('onboarding-next').click(); };
  $('panel').addEventListener('close', () => {
    if (!waitingForPlan) return;
    waitingForPlan = false;
    step = 1;
    show();
  });
  window.addEventListener('workshop-start', event => {
    clearTimeout(timer);
    difficulty = event.detail.mode;
    let seen = false;
    try { seen = localStorage.getItem(key) === 'done'; } catch {}
    if (!seen && !event.detail.hasProgress) timer = setTimeout(start,1000);
  });
})();


