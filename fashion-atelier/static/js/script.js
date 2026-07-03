(() => {
  const dropzone      = document.getElementById('dropzone');
  const fileInput      = document.getElementById('file-input');
  const previewImg      = document.getElementById('preview-img');
  const swatchEmpty      = document.getElementById('swatch-empty');
  const form              = document.getElementById('upload-form');
  const submitBtn          = document.getElementById('submit-btn');
  const invertToggle        = document.getElementById('invert-toggle');
  const errorMsg              = document.getElementById('error-msg');

  const tag           = document.getElementById('tag');
  const tagName        = document.getElementById('tag-name');
  const tagConfidence   = document.getElementById('tag-confidence-value');
  const tagSku           = document.getElementById('tag-sku');
  const threadList        = document.getElementById('thread-list');

  let selectedFile = null;

  // ---- helpers ----------------------------------------------------------

  function setError(msg) {
    errorMsg.textContent = msg || '';
  }

  function showPreview(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      previewImg.src = e.target.result;
      previewImg.classList.remove('hidden');
      swatchEmpty.classList.add('hidden');
    };
    reader.readAsDataURL(file);
  }

  function handleFile(file) {
    if (!file || !file.type.startsWith('image/')) {
      setError('Please choose an image file (JPG, PNG, or WEBP).');
      return;
    }
    setError('');
    selectedFile = file;
    submitBtn.disabled = false;
    showPreview(file);
  }

  function skuFor(label) {
    const code = label.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase();
    const num = Math.abs(
      [...label].reduce((acc, c) => acc + c.charCodeAt(0), 0) * 37
    ) % 10000;
    return `FM–${code}${String(num).padStart(4, '0')}`;
  }

  function renderResult(data) {
    tag.style.opacity = '0';
    setTimeout(() => {
      tagName.textContent = data.prediction;
      tagConfidence.textContent = data.confidence.toFixed(1);
      tagSku.textContent = skuFor(data.prediction);
      tag.style.opacity = '1';
    }, 120);

    threadList.innerHTML = '';
    data.ranked.forEach((row, i) => {
      const li = document.createElement('li');
      li.className = 'thread-row' + (i === 0 ? ' top' : '');
      li.innerHTML = `
        <span class="thread-name">${row.label}</span>
        <span class="thread-track"><span class="thread-fill"></span></span>
        <span class="thread-pct">${row.confidence.toFixed(1)}%</span>
      `;
      threadList.appendChild(li);
      requestAnimationFrame(() => {
        li.querySelector('.thread-fill').style.width = `${row.confidence}%`;
      });
    });
  }

  // ---- dropzone interactions ---------------------------------------------

  dropzone.addEventListener('click', () => fileInput.click());
  dropzone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fileInput.click();
    }
  });

  ['dragenter', 'dragover'].forEach((evt) =>
    dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropzone.classList.add('drag-over');
    })
  );
  ['dragleave', 'drop'].forEach((evt) =>
    dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropzone.classList.remove('drag-over');
    })
  );
  dropzone.addEventListener('drop', (e) => {
    const file = e.dataTransfer.files[0];
    handleFile(file);
  });

  fileInput.addEventListener('change', (e) => handleFile(e.target.files[0]));

  // ---- submit -------------------------------------------------------------

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!selectedFile) return;

    setError('');
    submitBtn.disabled = true;
    submitBtn.classList.add('loading');

    const formData = new FormData();
    formData.append('image', selectedFile);
    formData.append('invert', invertToggle.checked ? 'true' : 'false');

    try {
      const res = await fetch('/predict', { method: 'POST', body: formData });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Something went wrong reading that garment.');
      }
      renderResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      submitBtn.disabled = false;
      submitBtn.classList.remove('loading');
    }
  });
})();
