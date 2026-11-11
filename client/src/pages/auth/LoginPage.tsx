import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { iniciarFundoAgua } from '../../utils/fundoAgua';
import chipCorpo from '../../assets/login/chip-corpo.png';
import chipAvatar from '../../assets/login/chip-avatar.png';
import logoSantaCasa from '../../assets/login/logo-santa-casa.png';
import fundoBase from '../../assets/login/fundo-base.jpg';
import './LoginPage.css';

// "Lembrar usuário" guarda só o nome de usuário, nunca a senha.
const CHAVE_USUARIO = 'sic_usuario';

const AJUDA_SENHA =
  'Para redefinir sua senha, solicite suporte à equipe de TI ou ao gestor do seu setor.';

function lerUsuarioSalvo(): string {
  try {
    return localStorage.getItem(CHAVE_USUARIO) || '';
  } catch {
    return '';
  }
}

function salvarUsuario(usuario: string | null) {
  try {
    if (usuario) localStorage.setItem(CHAVE_USUARIO, usuario);
    else localStorage.removeItem(CHAVE_USUARIO);
  } catch {
    /* localStorage indisponível: segue sem lembrar */
  }
}

type VarsParticula = React.CSSProperties & Record<'--atraso' | '--dur' | '--deriva', string>;

// cx, cy, r, atraso (s), duração (s), deriva (px)
const PARTICULAS: ReadonlyArray<readonly [number, number, number, number, number, number]> = [
  [743, 654, 3, -9.1, 11.5, 28],
  [272, 874, 1.5, -12.7, 12.5, -29],
  [968, 928, 1.5, -3.4, 14.9, -33],
  [1773, 626, 2, -8.8, 15.1, -33],
  [1261, 906, 1.5, -13.7, 11.3, -23],
  [673, 929, 2, -7.6, 15.0, 31],
  [1751, 685, 1.5, -8.1, 15.5, 7],
  [279, 1060, 1.5, -7.9, 15.3, 23],
  [1473, 1044, 3, -10.9, 14.3, 18],
  [820, 806, 2, -11.1, 15.9, -9],
  [247, 807, 3, -12.3, 16.1, -4],
  [1327, 574, 1.5, -7.2, 12.2, 3],
  [391, 1000, 3, -0.5, 15.7, 31],
  [1253, 821, 2.5, -9.7, 15.2, 34],
  [1712, 967, 1.5, -11.8, 17.6, 20],
  [1507, 566, 1.5, -10.2, 13.2, 33],
  [1475, 956, 2.5, -10.0, 17.2, 4],
  [126, 972, 2.5, -2.4, 11.8, -33],
];

const TRILHAS = [
  'M0 420 H180 L230 470 H360',
  'M0 460 H140 L200 520 H300 L330 550',
  'M0 520 H110 L160 570 H250',
  'M0 240 H90 L140 190 H260',
  'M1920 300 H1760 L1710 250 H1590',
  'M1920 340 H1700 L1650 390 H1560',
  'M1920 880 H1780 L1730 830 H1640',
];

/** Camada SVG do fundo: trilhas de circuito, partículas e ícones de vidro de T.I. */
const FundoCamadas: React.FC = () => (
  <svg
    className="sl-fundo-camadas"
    viewBox="0 0 1920 1080"
    preserveAspectRatio="xMidYMid slice"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="sl-tile-fill" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#7cc4ff" stopOpacity=".16" />
        <stop offset="1" stopColor="#1d4ed8" stopOpacity=".04" />
      </linearGradient>
      <filter id="sl-glow" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="6" result="b" />
        <feMerge>
          <feMergeNode in="b" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>

    <g className="sl-camada-longe">
      <g fill="none" stroke="#9ff0ff" strokeWidth="3" strokeLinecap="round" filter="url(#sl-glow)">
        {TRILHAS.map((d, i) => (
          <path key={d} className={`sl-pulso sl-p${i + 1}`} pathLength={1000} d={d} />
        ))}
      </g>
      <g fill="#9fe9ff">
        {PARTICULAS.map(([cx, cy, r, atraso, dur, deriva], i) => (
          <circle
            key={i}
            className="sl-particula"
            cx={cx}
            cy={cy}
            r={r}
            style={{ '--atraso': `${atraso}s`, '--dur': `${dur}s`, '--deriva': `${deriva}px` } as VarsParticula}
          />
        ))}
      </g>
    </g>

    <g className="sl-camada-perto">
      {/* monitor */}
      <g className="sl-flutua">
        <g transform="translate(1640 70) rotate(-8)">
          <rect width="150" height="120" rx="26" fill="url(#sl-tile-fill)" stroke="#9cd2ff" strokeOpacity=".35" strokeWidth="1.5" />
          <g fill="none" stroke="#bfe6ff" strokeOpacity=".75" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" filter="url(#sl-glow)">
            <rect x="40" y="30" width="70" height="46" rx="6" />
            <path d="M75 76 v14 M58 92 h34" />
          </g>
        </g>
      </g>
      {/* headset */}
      <g className="sl-flutua sl-f2">
        <g transform="translate(1700 600) rotate(10)">
          <rect width="130" height="110" rx="24" fill="url(#sl-tile-fill)" stroke="#9cd2ff" strokeOpacity=".3" strokeWidth="1.5" />
          <g fill="none" stroke="#bfe6ff" strokeOpacity=".7" strokeWidth="5" strokeLinecap="round" filter="url(#sl-glow)">
            <path d="M38 66 v-10 a27 27 0 0 1 54 0 v10" />
            <rect x="32" y="60" width="12" height="22" rx="5" />
            <rect x="86" y="60" width="12" height="22" rx="5" />
            <path d="M92 82 q0 12 -18 12" />
          </g>
        </g>
      </g>
      {/* Wi-Fi */}
      <g className="sl-flutua sl-f3">
        <g transform="translate(120 700) rotate(-12)">
          <rect width="130" height="110" rx="24" fill="url(#sl-tile-fill)" stroke="#9cd2ff" strokeOpacity=".3" strokeWidth="1.5" />
          <g fill="none" stroke="#bfe6ff" strokeOpacity=".7" strokeWidth="5" strokeLinecap="round" filter="url(#sl-glow)">
            <path d="M33 48 a46 46 0 0 1 64 0" />
            <path d="M44 61 a30 30 0 0 1 42 0" />
            <path d="M55 74 a14 14 0 0 1 20 0" />
          </g>
          <circle cx="65" cy="86" r="5" fill="#bfe6ff" fillOpacity=".8" />
        </g>
      </g>
      {/* engrenagem */}
      <g className="sl-flutua sl-f4">
        <g transform="translate(70 60) rotate(6)" opacity=".75">
          <rect width="110" height="96" rx="22" fill="url(#sl-tile-fill)" stroke="#9cd2ff" strokeOpacity=".28" strokeWidth="1.5" />
          <g fill="none" stroke="#bfe6ff" strokeOpacity=".7" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" transform="translate(31 24) scale(2)">
            <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
            <circle cx="12" cy="12" r="3" />
          </g>
        </g>
      </g>
    </g>
  </svg>
);

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [usuarioSalvo] = useState(lerUsuarioSalvo);
  const [loginOrRe, setLoginOrRe] = useState(usuarioSalvo);
  const [senha, setSenha] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(Boolean(usuarioSalvo));
  const [error, setError] = useState<string | null>(null);
  const [showPasswordHelp, setShowPasswordHelp] = useState(false);
  const [loading, setLoading] = useState(false);

  const raizRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const usuarioRef = useRef<HTMLInputElement>(null);
  const senhaRef = useRef<HTMLInputElement>(null);

  // Foco inicial: com usuário lembrado, vai direto para a senha
  useEffect(() => {
    (usuarioSalvo ? senhaRef : usuarioRef).current?.focus();
  }, [usuarioSalvo]);

  // Efeito de água (WebGL) no fundo
  useEffect(() => {
    if (!canvasRef.current) return;
    return iniciarFundoAgua({ canvas: canvasRef.current, imagem: fundoBase });
  }, []);

  // Parallax suave das camadas, seguindo o ponteiro
  useEffect(() => {
    const raiz = raizRef.current;
    if (!raiz || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const alvo = { x: 0, y: 0 };
    const atual = { x: 0, y: 0 };
    let quadro = 0;

    const passo = () => {
      atual.x += (alvo.x - atual.x) * 0.06;
      atual.y += (alvo.y - atual.y) * 0.06;
      raiz.style.setProperty('--mx', atual.x.toFixed(3));
      raiz.style.setProperty('--my', atual.y.toFixed(3));
      // para quando alcança o ponteiro; volta a rodar no próximo movimento
      const parado = Math.abs(alvo.x - atual.x) < 0.001 && Math.abs(alvo.y - atual.y) < 0.001;
      quadro = parado ? 0 : requestAnimationFrame(passo);
    };
    const aoMover = (e: PointerEvent) => {
      alvo.x = (e.clientX / window.innerWidth) * 2 - 1;
      alvo.y = (e.clientY / window.innerHeight) * 2 - 1;
      if (!quadro) quadro = requestAnimationFrame(passo);
    };

    window.addEventListener('pointermove', aoMover, { passive: true });
    return () => {
      window.removeEventListener('pointermove', aoMover);
      cancelAnimationFrame(quadro);
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const usuario = loginOrRe.trim();
    setShowPasswordHelp(false);

    if (!usuario || !senha) {
      setError('Preencha usuário e senha para entrar.');
      (usuario ? senhaRef : usuarioRef).current?.focus();
      return;
    }

    salvarUsuario(rememberMe ? usuario : null);

    try {
      setLoading(true);
      setError(null);
      await login(usuario, senha);
      navigate('/collaborator');
    } catch (err: any) {
      setError(err.message || 'Falha na autenticação');
    } finally {
      setLoading(false);
    }
  };

  const mensagem = error ?? (showPasswordHelp ? AJUDA_SENHA : '');

  return (
    <div className="sic-login" ref={raizRef}>
      <canvas className="sl-fundo-agua" ref={canvasRef} aria-hidden="true" />
      <FundoCamadas />

      <main className="sl-conjunto">
        <img className="sl-chip-escorado" src={chipCorpo} alt="" />
        <div className="sl-mascote" aria-hidden="true">
          <img src={chipAvatar} alt="" />
          <span className="sl-online" />
        </div>

        <section className="sl-cartao" aria-labelledby="sl-titulo">
          <img className="sl-logo" src={logoSantaCasa} alt="Santa Casa de Pelotas" />
          <h1 className="sl-titulo" id="sl-titulo">SIC</h1>
          <p className="sl-nome-sistema">Sistema Integrado de Chamados</p>
          <p className="sl-subtitulo">Portal do Colaborador</p>

          <form className="sl-form" onSubmit={handleSubmit} noValidate>
            <label className="sl-rotulo" htmlFor="sl-usuario">Usuário</label>
            <div className="sl-campo">
              <svg className="sl-icone" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21a8 8 0 0 1 16 0" />
              </svg>
              <input
                id="sl-usuario"
                ref={usuarioRef}
                type="text"
                value={loginOrRe}
                onChange={(e) => setLoginOrRe(e.target.value)}
                placeholder="Seu usuário de rede"
                autoComplete="username"
              />
            </div>

            <label className="sl-rotulo" htmlFor="sl-senha">Senha</label>
            <div className="sl-campo">
              <svg className="sl-icone" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="4" y="11" width="16" height="10" rx="2" />
                <path d="M8 11V7a4 4 0 0 1 8 0v4" />
              </svg>
              <input
                id="sl-senha"
                ref={senhaRef}
                type={showPassword ? 'text' : 'password'}
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                placeholder="Sua senha"
                autoComplete="current-password"
              />
              <button
                type="button"
                className="sl-ver-senha"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                aria-pressed={showPassword}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
                  <circle cx="12" cy="12" r="3" />
                  {showPassword && <path d="M4 4l16 16" />}
                </svg>
              </button>
            </div>

            <div className="sl-opcoes">
              <label className="sl-lembrar">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                Lembrar usuário
              </label>
              <button
                type="button"
                className="sl-esqueci"
                onClick={() => {
                  setError(null);
                  setShowPasswordHelp(true);
                }}
              >
                Esqueceu a senha?
              </button>
            </div>

            <button className="sl-entrar" type="submit" disabled={loading}>
              {loading ? 'Autenticando...' : 'Entrar'}
            </button>
            <div role="alert">
              {mensagem && <p className={`sl-mensagem${error ? '' : ' sl-info'}`}>{mensagem}</p>}
            </div>
          </form>
        </section>

        <p className="sl-rodape">
          <strong>Santa Casa de Pelotas</strong>
          <br />
          Tecnologia da Informação, versão 1.0
        </p>
      </main>
    </div>
  );
};
