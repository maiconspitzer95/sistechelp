import { OrderForm } from '../stock/OrderForm';
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../services/api';
import { Category, Sector, FormFieldOption } from '../../types';
import {
  Package,
  Monitor,
  Wifi,
  UserPlus,
  FileSpreadsheet,
  Code,
  Megaphone,
  Wrench,
  ArrowLeft,
  AlertCircle,
  Plus,
  Trash2,
  Send,
  HelpCircle,
  Image as ImageIcon,
  X,
} from 'lucide-react';

export const NewTicketPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [categories, setCategories] = useState<Category[]>([]);
  const [sectors, setSectors] = useState<Sector[]>([]);
  const [selectedCatSlug, setSelectedCatSlug] = useState<string>('software');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Campos padrão
  const [titulo, setTitulo] = useState('');
  const [descricao, setDescricao] = useState('');
  const [prioridade, setPrioridade] = useState<'baixa' | 'media' | 'alta' | 'urgente'>('media');
  const [setorId, setSetorId] = useState(user?.setor_id || '');
  const [vncOuIp, setVncOuIp] = useState('');

  // Opções dinâmicas carregadas do PostgreSQL
  const [softwareOptions, setSoftwareOptions] = useState<FormFieldOption[]>([]);
  const [hardwareOptions, setHardwareOptions] = useState<FormFieldOption[]>([]);
  const [maintenanceOptions, setMaintenanceOptions] = useState<FormFieldOption[]>([]);

  useEffect(() => {
    loadDynamicFormOptions();
  }, [selectedCatSlug]);

  const loadDynamicFormOptions = async () => {
    try {
      const [swRes, hwRes, maintRes] = await Promise.all([
        api.getFormOptions('?category=software&field=sistema_problema'),
        api.getFormOptions('?category=hardware-rede&field=tipo_equipamento'),
        api.getFormOptions('?category=manutencao&field=area_manutencao'),
      ]);
      setSoftwareOptions(swRes.options || []);
      setHardwareOptions(hwRes.options || []);
      setMaintenanceOptions(maintRes.options || []);
    } catch (err) {
      console.error('Erro ao carregar opções dinâmicas dos formulários:', err);
    }
  };

  // Estados para anexo de imagens de referência (Comunicação e Marketing)
  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<{ file: File; url: string }[]>([]);
  const [imageError, setImageError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      imagePreviews.forEach((p) => URL.revokeObjectURL(p.url));
    };
  }, [imagePreviews]);

  const handleImagesSelected = (files: FileList | File[]) => {
    setImageError(null);
    const newFiles: File[] = [];
    const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    const allowedExtensions = ['.png', '.jpg', '.jpeg', '.webp'];

    const totalAllowed = 5 - selectedImages.length;
    if (totalAllowed <= 0) {
      setImageError('Limite atingido: você pode anexar no máximo 5 imagens por chamado.');
      return;
    }

    const fileArray = Array.from(files);
    if (fileArray.length > totalAllowed) {
      setImageError(`Você só pode adicionar mais ${totalAllowed} imagem(ns). O limite é de 5 imagens por chamado.`);
    }

    const filesToProcess = fileArray.slice(0, totalAllowed);

    for (const file of filesToProcess) {
      const ext = '.' + file.name.split('.').pop()?.toLowerCase();
      if (!allowedTypes.includes(file.type.toLowerCase()) && !allowedExtensions.includes(ext)) {
        setImageError(`Arquivo inválido ("${file.name}"). Aceitamos apenas imagens PNG, JPG, JPEG e WEBP.`);
        continue;
      }
      if (file.size > 10 * 1024 * 1024) {
        setImageError(`A imagem "${file.name}" ultrapassa o limite máximo de 10 MB.`);
        continue;
      }
      newFiles.push(file);
    }

    if (newFiles.length > 0) {
      setSelectedImages((prev) => [...prev, ...newFiles]);
      const newPreviews = newFiles.map((file) => ({
        file,
        url: URL.createObjectURL(file),
      }));
      setImagePreviews((prev) => [...prev, ...newPreviews]);
    }
  };

  const handleRemoveImage = (indexToRemove: number) => {
    setImagePreviews((prev) => {
      const target = prev[indexToRemove];
      if (target?.url) URL.revokeObjectURL(target.url);
      return prev.filter((_, i) => i !== indexToRemove);
    });
    setSelectedImages((prev) => prev.filter((_, i) => i !== indexToRemove));
    setImageError(null);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  // Respostas específicas por categoria
  const [formAnswers, setFormAnswers] = useState<Record<string, any>>({});

  // Lista dinâmica de colaboradores para Solicitar Login (múltiplos no mesmo chamado!)
  const [colaboradoresLogin, setColaboradoresLogin] = useState<
    Array<{ nome: string; re: string; setor: string; cargo: string }>
  >([{ nome: '', re: '', setor: '', cargo: '' }]);

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    if (user?.setor_id && !setorId) {
      setSetorId(user.setor_id);
    }
  }, [user]);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      const [catData, secData] = await Promise.all([api.getCategories(), api.getSectors()]);
      setCategories(catData.categories || []);
      setSectors(secData.sectors || []);

      if (user?.setor_id) {
        setSetorId((prev) => prev || user.setor_id || '');
      }

      const paramCat = searchParams.get('cat');
      if (paramCat) {
        setSelectedCatSlug(paramCat);
      }
    } catch (err) {
      console.error('Erro ao carregar dados do formulário:', err);
    } finally {
      setLoading(false);
    }
  };

  const currentCategory = categories.find((c) => c.slug === selectedCatSlug) || categories[0];
  const isNoVnc = ['solicitar-login', 'relatorio', 'novo-programa', 'marketing', 'manutencao'].includes(selectedCatSlug);

  const handleFieldChange = (field: string, value: any) => {
    setFormAnswers((prev) => ({ ...prev, [field]: value }));
  };

  const handleAddCollaborator = () => {
    setColaboradoresLogin((prev) => [...prev, { nome: '', re: '', setor: '', cargo: '' }]);
  };

  const handleRemoveCollaborator = (index: number) => {
    if (colaboradoresLogin.length === 1) return;
    setColaboradoresLogin((prev) => prev.filter((_, i) => i !== index));
  };

  const handleCollaboratorChange = (index: number, field: string, val: string) => {
    setColaboradoresLogin((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: val };
      return copy;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const finalSetorId = setorId || user?.setor_id;
    if (!finalSetorId) {
      setError('Por favor, selecione o setor solicitante.');
      return;
    }

    let finalTitulo = titulo.trim();
    let finalDescricao = descricao.trim();

    if (selectedCatSlug === 'solicitar-login') {
      if (colaboradoresLogin.length === 0) {
        setError('Por favor, adicione ao menos um colaborador.');
        return;
      }

      for (let i = 0; i < colaboradoresLogin.length; i++) {
        const c = colaboradoresLogin[i];
        if (!c.nome.trim() || !c.re.trim() || !c.setor.trim()) {
          setError(`Por favor, preencha o Nome Completo, R.E. e Setor do colaborador #${i + 1}.`);
          return;
        }
      }

      // Geração automática do título conforme especificação:
      // 1 colaborador: "Solicitação de Login — João Silva"
      // Vários: "Solicitação de Login — 3 colaboradores"
      if (colaboradoresLogin.length === 1) {
        finalTitulo = `Solicitação de Login — ${colaboradoresLogin[0].nome.trim()}`;
      } else {
        finalTitulo = `Solicitação de Login — ${colaboradoresLogin.length} colaboradores`;
      }

      // Geração automática da descrição / resumo para a equipe de TI
      const descLinhas = [
        'Solicitação de liberação de login e acessos aos sistemas:',
        ...colaboradoresLogin.map(
          (c, idx) =>
            `• Colaborador ${idx + 1}: ${c.nome.trim()} (R.E.: ${c.re.trim()}) — Setor: ${c.setor.trim()}${
              c.cargo.trim() ? ` — Cargo: ${c.cargo.trim()}` : ''
            }`
        ),
      ];
      finalDescricao = descLinhas.join('\n');
    } else if (selectedCatSlug === 'relatorio') {
      const titRel = (formAnswers.titulo_relatorio || '').trim();
      const sistOrig = (formAnswers.sistema_origem || '').trim();
      const necess = (formAnswers.necessidades_relatorio || '').trim();
      const filtros = (formAnswers.filtros_necessarios || '').trim();

      if (!titRel) {
        setError('Por favor, informe o Título do Relatório.');
        return;
      }
      if (!sistOrig) {
        setError('Por favor, informe o Sistema ou Módulo de Origem dos Dados.');
        return;
      }
      if (!necess) {
        setError('Por favor, descreva o que é necessário para o relatório.');
        return;
      }

      // Preenchimento automático do título com o Título do Relatório
      finalTitulo = titRel;

      // Descrição interna gerada a partir das especificações
      finalDescricao = [
        'ESPECIFICAÇÕES DO RELATÓRIO',
        `• Título do Relatório: ${titRel}`,
        `• Sistema ou Módulo de Origem dos Dados: ${sistOrig}`,
        '',
        'O que é necessário para o relatório:',
        necess,
        '',
        'Filtros Necessários:',
        filtros || 'Nenhum filtro específico informado',
      ].join('\n');
    } else if (selectedCatSlug === 'novo-programa') {
      const descSw = (formAnswers.descreva_software || '').trim();
      const procAt = (formAnswers.processo_atual || '').trim();
      const benef = (formAnswers.beneficios_esperados || '').trim();

      if (!descSw) {
        setError('Por favor, descreva o Novo Software.');
        return;
      }
      if (!procAt) {
        setError('Por favor, explique como o processo funciona atualmente.');
        return;
      }
      if (!benef) {
        setError('Por favor, descreva os benefícios esperados para a Santa Casa.');
        return;
      }

      const cleanProposta = descSw.replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim();
      const resumo = cleanProposta.length > 60 ? cleanProposta.substring(0, 57).trim() + '...' : cleanProposta;
      finalTitulo = `Solicitação de Novo Software — ${resumo || 'Nova Proposta'}`;

      finalDescricao = [
        'PROPOSTA DE NOVO SOFTWARE',
        '',
        'Descreva o Novo Software:',
        descSw,
        '',
        'Como o Processo Funciona Atualmente:',
        procAt,
        '',
        'Benefícios Esperados para a Santa Casa:',
        benef,
      ].join('\n');
    } else {
      if (selectedCatSlug === 'manutencao' && !String(formAnswers.area_manutencao || '').trim()) {
        setError('Por favor, selecione a área de manutenção.');
        return;
      }
      if (!finalTitulo || !finalDescricao) {
        setError('Por favor, informe o título e a descrição do problema');
        return;
      }
    }

    try {
      setSubmitting(true);
      setError(null);

      const isNoVnc = ['solicitar-login', 'relatorio', 'novo-programa', 'marketing', 'manutencao'].includes(selectedCatSlug);

      if (selectedCatSlug === 'marketing' && selectedImages.length > 0) {
        const formData = new FormData();
        formData.append('categoria_id', currentCategory.id);
        formData.append('setor_solicitante_id', finalSetorId);
        formData.append('titulo', finalTitulo);
        formData.append('descricao', finalDescricao);
        formData.append('prioridade', prioridade);
        formData.append('vnc_ou_ip', '');
        formData.append('respostas', JSON.stringify(formAnswers));
        formData.append('colaboradores_acesso', JSON.stringify([]));

        for (const img of selectedImages) {
          formData.append('imagens', img);
        }

        const res = await api.createTicket(formData);
        navigate(`/collaborator/tickets/${res.ticket.id}`);
      } else {
        const payload = {
          categoria_id: currentCategory.id,
          setor_solicitante_id: finalSetorId,
          titulo: finalTitulo,
          descricao: finalDescricao,
          prioridade: (selectedCatSlug === 'relatorio' || selectedCatSlug === 'novo-programa') ? 'media' : prioridade,
          vnc_ou_ip: isNoVnc ? null : (vncOuIp.trim() || null),
          respostas: formAnswers,
          colaboradores_acesso: selectedCatSlug === 'solicitar-login' ? colaboradoresLogin : [],
        };

        const res = await api.createTicket(payload);
        navigate(`/collaborator/tickets/${res.ticket.id}`);
      }
      } catch (err: any) {
      setError(err.message || 'Erro ao registrar chamado');
    } finally {
      setSubmitting(false);
    }
  };

  const getCatIcon = (slug: string) => {
    switch (slug) {
      case 'pedidos': return <Package className="w-5 h-5" />;
      case 'software':
        return <Monitor className="w-5 h-5" />;
      case 'hardware-rede':
        return <Wifi className="w-5 h-5" />;
      case 'solicitar-login':
        return <UserPlus className="w-5 h-5" />;
      case 'relatorio':
        return <FileSpreadsheet className="w-5 h-5" />;
      case 'novo-programa':
        return <Code className="w-5 h-5" />;
      case 'marketing':
        return <Megaphone className="w-5 h-5" />;
      case 'manutencao':
        return <Wrench className="w-5 h-5" />;
      default:
        return <HelpCircle className="w-5 h-5" />;
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-xs text-slate-400">Carregando formulários...</div>;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Botão Voltar e Cabeçalho */}
      <div className="flex items-center space-x-3">
        <button
          type="button"
          onClick={() => navigate('/collaborator')}
          className="inline-flex items-center space-x-1.5 p-2 px-3 bg-white border border-slate-200 hover:bg-slate-50 hover:text-blue-700 rounded-xl transition text-slate-600 text-xs font-semibold shadow-2xs group cursor-pointer"
          title="Voltar ao Portal Principal"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
          <span>Portal Principal</span>
        </button>
        <div>
          <h1 className="text-xl font-bold text-slate-800">Abrir Novo Chamado</h1>
          <p className="text-xs text-slate-500">
            Selecione a categoria e preencha os detalhes para a equipe de atendimento da Santa Casa
          </p>
        </div>
      </div>

      {/* Seleção de Categoria Dinâmica */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-4 gap-3">
        {categories.map((c) => (
          <button
            key={c.slug}
            type="button"
            onClick={() => {
              setSelectedCatSlug(c.slug);
              setFormAnswers({});
              setError(null);
            }}
            className={`p-3.5 rounded-2xl border text-left transition flex flex-col items-start justify-start gap-2 h-full ${
              selectedCatSlug === c.slug
                ? 'border-blue-600 bg-blue-50/70 text-blue-800 shadow-sm font-semibold'
                : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
            }`}
          >
            <div
              className={`p-2 rounded-xl ${
                selectedCatSlug === c.slug ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {getCatIcon(c.slug)}
            </div>
            <div className="text-xs leading-snug">{c.nome}</div>
          </button>
        ))}
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Formulário Principal */}
      {selectedCatSlug === 'pedidos' ? <OrderForm /> : <form onSubmit={handleSubmit} className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-8 space-y-6">
        <div className="border-b border-slate-100 pb-4">
          <h2 className="text-base font-bold text-slate-800">
            Formulário de {currentCategory?.nome}
          </h2>
          <p className="text-xs text-slate-500 mt-1">{currentCategory?.descricao}</p>
        </div>

        {/* ========================================================================= */}
        {/* CAMPOS COMUNS: Setor, VNC e Prioridade (Apenas para Software, Hardware e Login) */}
        {/* ========================================================================= */}
        {selectedCatSlug !== 'relatorio' && selectedCatSlug !== 'novo-programa' && (
          <div
            className={`grid grid-cols-1 ${
              isNoVnc ? 'sm:grid-cols-2' : 'sm:grid-cols-3'
            } gap-4`}
          >
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Setor / Unidade Solicitante *
              </label>
              <select
                value={setorId}
                onChange={(e) => setSetorId(e.target.value)}
                required
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-blue-600 focus:bg-white"
              >
                <option value="">Selecione o setor...</option>
                {sectors.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nome}
                  </option>
                ))}
              </select>
            </div>

            {/* VNC aparece apenas quando se aplica (Software e Hardware/Rede). Oculto em Login, Marketing e Manutenção */}
            {!isNoVnc && (
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  VNC ou Identificação do PC
                </label>
                <input
                  type="text"
                  value={vncOuIp}
                  onChange={(e) => setVncOuIp(e.target.value)}
                  placeholder="Ex: 10.0.14.32 ou TI-BC-01"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Prioridade Sugerida
              </label>
              <select
                value={prioridade}
                onChange={(e) => setPrioridade(e.target.value as any)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-blue-600 focus:bg-white"
              >
                <option value="baixa">Baixa (Dúvidas ou rotina)</option>
                <option value="media">Média (Atendimento padrão)</option>
                <option value="alta">Alta (Impacto no setor)</option>
                <option value="urgente">Urgente (Parada crítica assistencial)</option>
              </select>
            </div>
          </div>
        )}

        {/* Título e Resumo Geral — Omitidos nas categorias Solicitar Login, Relatório e Novo Software */}
        {selectedCatSlug !== 'solicitar-login' && selectedCatSlug !== 'relatorio' && selectedCatSlug !== 'novo-programa' && (
          <div className="space-y-4">
            {selectedCatSlug === 'manutencao' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Área de manutenção *
                </label>
                <select
                  value={formAnswers.area_manutencao || ''}
                  onChange={(e) => handleFieldChange('area_manutencao', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-medium focus:ring-2 focus:ring-blue-600 focus:bg-white"
                >
                  <option value="">Selecione a área de manutenção</option>
                  {maintenanceOptions.map((opt) => (
                    <option key={opt.id} value={opt.nome}>
                      {opt.nome}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Título do Chamado *
              </label>
              <input
                type="text"
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                placeholder={
                  selectedCatSlug === 'marketing'
                    ? 'Ex: Solicitação de arte para campanha de vacinação'
                    : selectedCatSlug === 'manutencao'
                    ? 'Ex: Ar-condicionado não está funcionando'
                    : 'Ex: Impressora de etiquetas não responde no Bloco Cirúrgico'
                }
                required
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-medium focus:ring-2 focus:ring-blue-600 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                {selectedCatSlug === 'marketing' ? 'DESCRIÇÃO DA SOLICITAÇÃO *' : 'Descrição Detalhada do Problema *'}
              </label>
              <textarea
                rows={selectedCatSlug === 'marketing' ? 4 : 3}
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                placeholder={
                  selectedCatSlug === 'marketing'
                    ? 'Descreva o material desejado. Ex.: placa, cartaz, banner ou arte digital. Informe o texto que deverá aparecer, tamanho ou medidas, cores desejadas, quantidade, local onde será utilizado ou instalado e outras orientações importantes.'
                    : selectedCatSlug === 'manutencao'
                    ? 'Descreva o problema encontrado e, se necessário, informe a localização exata do equipamento ou ambiente.'
                    : 'Descreva detalhadamente o que está ocorrendo, horário de início e pessoas afetadas...'
                }
                required
                className={`w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-blue-600 focus:bg-white resize-y ${
                  selectedCatSlug === 'marketing' ? 'min-h-[110px]' : ''
                }`}
              />
            </div>

            {/* Campo de Anexar Imagens de Referência — Exclusivo de Comunicação e Marketing */}
            {selectedCatSlug === 'marketing' && (
              <div className="space-y-2 pt-1">
                <div>
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      ANEXE ALGUM EXEMPLO
                    </label>
                    <span className="text-[11px] text-slate-400 font-medium">Opcional</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Se possuir uma imagem, modelo ou referência do material desejado, anexe aqui para ajudar nossa equipe.
                  </p>
                </div>

                {/* Área de Upload com borda tracejada e ícone de imagem */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    if (e.dataTransfer.files) {
                      handleImagesSelected(e.dataTransfer.files);
                    }
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all duration-200 flex flex-col items-center justify-center ${
                    isDragging
                      ? 'border-blue-600 bg-blue-50/80 scale-[1.01]'
                      : 'border-blue-200 hover:border-blue-400 bg-blue-50/30 hover:bg-blue-50/50'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept="image/png,image/jpeg,image/jpg,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files) {
                        handleImagesSelected(e.target.files);
                        e.target.value = '';
                      }
                    }}
                  />
                  <div className="w-12 h-12 rounded-2xl bg-blue-100/70 flex items-center justify-center text-blue-600 mb-2">
                    <ImageIcon className="w-6 h-6" />
                  </div>
                  <p className="text-xs font-bold text-slate-700">
                    Arraste imagens aqui ou clique para selecionar
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    PNG, JPG ou WEBP — até 10 MB por imagem
                  </p>
                </div>

                {/* Alerta de validação amigável */}
                {imageError && (
                  <div className="flex items-center space-x-1.5 p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{imageError}</span>
                  </div>
                )}

                {/* Miniaturas das imagens selecionadas */}
                {imagePreviews.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="font-semibold text-slate-700">
                        Imagens selecionadas ({imagePreviews.length}/5):
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                      {imagePreviews.map((item, idx) => (
                        <div
                          key={idx}
                          className="relative group bg-white border border-slate-200 rounded-2xl p-2 shadow-xs hover:shadow-sm transition"
                        >
                          <div className="w-full h-24 rounded-xl overflow-hidden bg-slate-100 flex items-center justify-center">
                            <img
                              src={item.url}
                              alt={item.file.name}
                              className="w-full h-full object-cover"
                            />
                          </div>

                          <div className="mt-1.5 px-0.5">
                            <p
                              className="text-[11px] font-semibold text-slate-800 truncate"
                              title={item.file.name}
                            >
                              {item.file.name}
                            </p>
                            <p className="text-[10px] text-slate-400">
                              {formatFileSize(item.file.size)}
                            </p>
                          </div>

                          {/* Botão Remover antes do envio */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemoveImage(idx);
                            }}
                            className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-rose-500 hover:bg-rose-600 text-white flex items-center justify-center shadow-md transition"
                            title="Remover imagem"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* CAMPOS ESPECÍFICOS: 1. SOFTWARE */}
        {/* ========================================================================= */}
        {selectedCatSlug === 'software' && (
          <div className="p-4 bg-blue-50/50 rounded-2xl border border-blue-100 space-y-4">
            <h3 className="text-xs font-bold text-blue-900 uppercase tracking-wider">
              QUAL SISTEMA OU MÓDULO APRESENTA PROBLEMAS?
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Sistema com Problema
                </label>
                <select
                  value={formAnswers.sistema_problema || ''}
                  onChange={(e) => handleFieldChange('sistema_problema', e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs"
                >
                  <option value="">Selecione o sistema (opcional)...</option>
                  {softwareOptions.map((opt) => (
                    <option key={opt.id} value={opt.nome}>
                      {opt.nome}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mensagem de Erro Exibida na Tela
                </label>
                <input
                  type="text"
                  placeholder="Ex: Erro 1005: Registro bloqueado por outro usuário"
                  value={formAnswers.mensagem_erro || ''}
                  onChange={(e) => handleFieldChange('mensagem_erro', e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs"
                />
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* CAMPOS ESPECÍFICOS: 2. HARDWARE E REDE */}
        {/* ========================================================================= */}
        {selectedCatSlug === 'hardware-rede' && (
          <div className="p-4 bg-cyan-50/50 rounded-2xl border border-cyan-100 space-y-4">
            <h3 className="text-xs font-bold text-cyan-900 uppercase tracking-wider">
              Detalhes do Equipamento / Infraestrutura
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tipo de Equipamento ou Serviço *
                </label>
                <select
                  value={formAnswers.tipo_equipamento || ''}
                  onChange={(e) => handleFieldChange('tipo_equipamento', e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs"
                >
                  <option value="">Selecione o tipo de equipamento...</option>
                  {hardwareOptions.map((opt) => (
                    <option key={opt.id} value={opt.nome}>
                      {opt.nome}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Localização Exata na Unidade
                </label>
                <input
                  type="text"
                  placeholder="Ex: Balcão central ao lado do leito 4"
                  value={formAnswers.localizacao_exata || ''}
                  onChange={(e) => handleFieldChange('localizacao_exata', e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs"
                />
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* CAMPOS ESPECÍFICOS: 3. SOLICITAR LOGIN (MÚLTIPLOS COLABORADORES) */}
        {/* ========================================================================= */}
        {selectedCatSlug === 'solicitar-login' && (
          <div className="p-4 bg-emerald-50/50 rounded-2xl border border-emerald-100 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold text-emerald-900 uppercase tracking-wider">
                  Colaboradores para Liberação de Acesso
                </h3>
                <p className="text-[11px] text-slate-500">
                  Você pode solicitar acesso para múltiplos colaboradores no mesmo chamado.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddCollaborator}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1 shadow-sm transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Adicionar Colaborador</span>
              </button>
            </div>

            <div className="space-y-3">
              {colaboradoresLogin.map((colab, idx) => (
                <div
                  key={idx}
                  className="p-3 bg-white rounded-xl border border-emerald-200 grid grid-cols-1 sm:grid-cols-4 gap-2 items-center"
                >
                  <input
                    type="text"
                    value={colab.nome}
                    onChange={(e) => handleCollaboratorChange(idx, 'nome', e.target.value)}
                    placeholder="Nome Completo do Funcionário"
                    className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-emerald-500"
                    required
                  />
                  <input
                    type="text"
                    value={colab.re}
                    onChange={(e) => handleCollaboratorChange(idx, 're', e.target.value)}
                    placeholder="R.E. do Colaborador"
                    className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-emerald-500"
                    required
                  />
                  <input
                    type="text"
                    value={colab.setor}
                    onChange={(e) => handleCollaboratorChange(idx, 'setor', e.target.value)}
                    placeholder="Setor de Atuação"
                    className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-emerald-500"
                    required
                  />
                  <div className="flex items-center space-x-2">
                    <input
                      type="text"
                      value={colab.cargo}
                      onChange={(e) => handleCollaboratorChange(idx, 'cargo', e.target.value)}
                      placeholder="Cargo / Função"
                      className="flex-1 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-emerald-500"
                    />
                    {colaboradoresLogin.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveCollaborator(idx)}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* CAMPOS ESPECÍFICOS: 4. RELATÓRIO (COM SETOR SOLICITANTE ANTES DAS ESPECIFICAÇÕES) */}
        {/* ========================================================================= */}
        {selectedCatSlug === 'relatorio' && (
          <div className="space-y-6">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Setor / Unidade Solicitante *
              </label>
              <select
                value={setorId}
                onChange={(e) => setSetorId(e.target.value)}
                required
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-blue-600 focus:bg-white"
              >
                <option value="">Selecione o setor...</option>
                {sectors.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nome}
                  </option>
                ))}
              </select>
            </div>

            <div className="p-5 sm:p-6 bg-amber-50/50 rounded-3xl border border-amber-200/80 shadow-xs space-y-5">
              <div className="border-b border-amber-200/60 pb-3">
                <h3 className="text-xs font-bold text-amber-950 uppercase tracking-wider">
                  ESPECIFICAÇÕES DO RELATÓRIO
                </h3>
                <p className="text-[11px] text-amber-800/80 mt-0.5">
                  Preencha os detalhes e necessidades para que a equipe de TI extraia os dados com precisão.
                </p>
              </div>

              {/* Primeira linha: Título do Relatório e Sistema / Módulo de Origem dos Dados */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Título do Relatório *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Relatório de Atendimentos por Convênio"
                    value={formAnswers.titulo_relatorio || ''}
                    onChange={(e) => handleFieldChange('titulo_relatorio', e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-medium focus:ring-2 focus:ring-amber-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Sistema ou Módulo de Origem dos Dados *
                  </label>
                  <input
                    type="text"
                    required
                    list="sistemas-origem-list"
                    placeholder="Ex: SISHOS / PEP — Módulo de Internação"
                    value={formAnswers.sistema_origem || ''}
                    onChange={(e) => handleFieldChange('sistema_origem', e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-medium focus:ring-2 focus:ring-amber-500 focus:bg-white"
                  />
                  <datalist id="sistemas-origem-list">
                    <option value="SISHOS / PEP — Módulo de Internação" />
                    <option value="SISHOS / PEP — Ambulatório e Consultórios" />
                    <option value="SISHOS / PEP — Faturamento e Convênios" />
                    <option value="PEP Enfermagem — Censo e Evoluções" />
                    <option value="Prontuário Eletrônico do Paciente" />
                    <option value="Laboratório / PACS / Imagens" />
                    <option value="Farmácia / Estoque Central" />
                    <option value="Financeiro / Contabilidade" />
                    <option value="Recursos Humanos / Departamento Pessoal" />
                  </datalist>
                </div>
              </div>

              {/* Segunda linha: O que é necessário para o relatório? (largura total) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  O que é necessário para o relatório? *
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="Descreva quais informações devem aparecer no relatório. Ex.: número do atendimento, nome do paciente, data, setor, convênio, profissional responsável, valores, totais..."
                  value={formAnswers.necessidades_relatorio || ''}
                  onChange={(e) => handleFieldChange('necessidades_relatorio', e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-xs leading-relaxed focus:ring-2 focus:ring-amber-500 focus:bg-white"
                />
              </div>

              {/* Terceira linha: Filtros Necessários (largura total) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Filtros Necessários
                </label>
                <textarea
                  rows={3}
                  placeholder="Ex.: Período inicial e final, setor, convênio, médico, tipo de atendimento, situação..."
                  value={formAnswers.filtros_necessarios || ''}
                  onChange={(e) => handleFieldChange('filtros_necessarios', e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-xs leading-relaxed focus:ring-2 focus:ring-amber-500 focus:bg-white"
                />
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* CAMPOS ESPECÍFICOS: 5. NOVO SOFTWARE (COM SETOR SOLICITANTE ANTES DA PROPOSTA) */}
        {/* ========================================================================= */}
        {selectedCatSlug === 'novo-programa' && (
          <div className="space-y-6">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Setor / Unidade Solicitante *
              </label>
              <select
                value={setorId}
                onChange={(e) => setSetorId(e.target.value)}
                required
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-blue-600 focus:bg-white"
              >
                <option value="">Selecione o setor...</option>
                {sectors.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nome}
                  </option>
                ))}
              </select>
            </div>

            <div className="p-5 sm:p-6 bg-purple-50/50 rounded-3xl border border-purple-200/80 shadow-xs space-y-5">
              <div className="border-b border-purple-200/60 pb-3">
                <h3 className="text-xs font-bold text-purple-950 uppercase tracking-wider">
                  PROPOSTA DE NOVO SOFTWARE
                </h3>
                <p className="text-[11px] text-purple-800/80 mt-0.5">
                  Descreva sua ideia de desenvolvimento ou automação para a equipe de tecnologia avaliar.
                </p>
              </div>

              {/* 1. Descreva o Novo Software */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Descreva o Novo Software *
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="Descreva o software que deseja desenvolver, sua finalidade, quais funcionalidades deverá possuir e qual problema pretende resolver."
                  value={formAnswers.descreva_software || ''}
                  onChange={(e) => handleFieldChange('descreva_software', e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-xs leading-relaxed focus:ring-2 focus:ring-purple-500 focus:bg-white"
                />
              </div>

              {/* 2. Como o Processo Funciona Atualmente? */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Como o Processo Funciona Atualmente? *
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Explique como essa atividade é realizada hoje. Ex.: planilhas de Excel, formulários impressos, controles manuais, mensagens ou sistemas existentes."
                  value={formAnswers.processo_atual || ''}
                  onChange={(e) => handleFieldChange('processo_atual', e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-xs leading-relaxed focus:ring-2 focus:ring-purple-500 focus:bg-white"
                />
              </div>

              {/* 3. Benefícios Esperados para a Santa Casa */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Benefícios Esperados para a Santa Casa *
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Descreva os benefícios esperados. Ex.: redução de retrabalho, economia de tempo, melhoria dos processos, segurança das informações e maior eficiência."
                  value={formAnswers.beneficios_esperados || ''}
                  onChange={(e) => handleFieldChange('beneficios_esperados', e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-xs leading-relaxed focus:ring-2 focus:ring-purple-500 focus:bg-white"
                />
              </div>
            </div>
          </div>
        )}

        {/* Botão de Envio */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-end space-x-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="px-5 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold transition"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white rounded-xl text-xs font-bold shadow-lg shadow-blue-600/30 flex items-center space-x-2 transition"
          >
            <Send className="w-4 h-4" />
            <span>{submitting ? 'Registrando Chamado...' : 'Registrar Chamado'}</span>
          </button>
        </div>
      </form>}
    </div>
  );
};
