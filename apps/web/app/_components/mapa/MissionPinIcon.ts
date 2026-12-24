import L from 'leaflet';

export function criarPinMissao(valor: number, urgente?: boolean, selecionada?: boolean): L.DivIcon {
  const corFundo = selecionada
    ? '#54F5B0'
    : urgente
      ? '#EF4444'
      : '#16C784';
  const corTexto = selecionada || !urgente ? '#091321' : '#FFFFFF';
  const pulso = urgente
    ? '<span class="trampos-pin-pulse"></span>'
    : '';
  const valorTexto = `R$ ${Math.round(valor)}`;

  return L.divIcon({
    className: 'trampos-div-icon',
    html: `
      <div class="trampos-pin-wrapper ${selecionada ? 'is-selected' : ''}">
        ${pulso}
        <div class="trampos-pin-badge" style="background:${corFundo};color:${corTexto};border-color:${selecionada ? '#FFFFFF' : 'rgba(9,19,33,0.4)'}">
          ${valorTexto}
        </div>
        <div class="trampos-pin-tip" style="border-top-color:${corFundo}"></div>
      </div>
    `,
    iconSize: [74, 34],
    iconAnchor: [37, 34],
    popupAnchor: [0, -34],
  });
}

export function criarPinUsuario(): L.DivIcon {
  return L.divIcon({
    className: 'trampos-div-icon',
    html: `
      <div class="trampos-user-dot">
        <span class="trampos-user-ring"></span>
        <span class="trampos-user-core"></span>
      </div>
    `,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

export function criarPinExecutor(): L.DivIcon {
  return L.divIcon({
    className: 'trampos-div-icon',
    html: `
      <div class="trampos-executor-pin">
        <span class="trampos-executor-ring"></span>
        <span class="trampos-executor-core">⚡</span>
      </div>
    `,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  });
}

export function criarPinPonto(label: 'A' | 'B' | '★', cor: string): L.DivIcon {
  return L.divIcon({
    className: 'trampos-div-icon',
    html: `
      <div class="trampos-point-pin" style="background:${cor}">
        <span>${label}</span>
      </div>
    `,
    iconSize: [30, 30],
    iconAnchor: [15, 30],
    popupAnchor: [0, -30],
  });
}
