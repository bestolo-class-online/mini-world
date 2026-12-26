const loader = document.getElementById('loader');
const loaderMsg = document.getElementById('loader-msg');

function waitFrameWithTimeout(ms = 600) {
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      resolve();
    };
    requestAnimationFrame(() => requestAnimationFrame(finish));
    setTimeout(finish, ms);
  });
}

async function boot() {
  try {
    const mod = await import('./main.js');
    if (mod && typeof mod.ready === 'function') {
      await mod.ready();
    }
    await waitFrameWithTimeout(600);
    if (loader) {
      loader.classList.add('hidden');
      setTimeout(() => loader.remove(), 650);
    }
  } catch (err) {
    console.error('[boot error]', err);
    if (loaderMsg) {
      loaderMsg.textContent = '無法啟動 3D 畫面，請確認瀏覽器支援 WebGL 後重新整理。';
    }
  }
}

boot();
