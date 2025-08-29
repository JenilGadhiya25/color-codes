document.querySelectorAll('.container div').forEach((div, index) => {
  div.addEventListener('click', () => {
    const hexCode = div.querySelector('.text').textContent;
    navigator.clipboard.writeText(hexCode).then(() => {
      const notification = document.getElementById('notification');
      notification.style.display = 'block';
      setTimeout(() => notification.style.display = 'none', 2000);
    });
    document.body.style.background = hexCode;
  });
});

document.querySelectorAll('.color-picker input').forEach((input, index) => {
  input.addEventListener('input', () => {
    const colorDiv = document.querySelector(`.color${index + 1}`);
    const textDiv = colorDiv.querySelector('.text');
    colorDiv.style.background = input.value;
    textDiv.textContent = input.value;
    colorDiv.style.color = getContrastColor(input.value);
  });
});

function getContrastColor(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const brightness = (r * 299 + g * 587 + b * 114) / 1000;
  return brightness > 128 ? '#000000' : '#FFFFFF';
}



