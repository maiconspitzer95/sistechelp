import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { api, apiRequest } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import './stock.css';

interface CatalogMaterial {
  id: string;
  codigo: string;
  nome: string;
  unidade: string;
  disponivel: boolean;
}

function MaterialSelect({
  materials,
  value,
  onChange,
}: {
  materials: CatalogMaterial[];
  value: string;
  onChange: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const selected = materials.find((m) => m.id === value);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="stock-select" ref={containerRef}>
      <button
        type="button"
        className="stock-select-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span>
          {selected
            ? `${selected.codigo} — ${selected.nome} (${selected.unidade})`
            : 'Selecione o material'}
        </span>
        <ChevronDown size={16} />
      </button>
      {open && (
        <ul className="stock-select-menu" role="listbox">
          {materials.length === 0 && (
            <li className="stock-select-empty">Nenhum material disponível</li>
          )}
          {materials.map((m) => {
            const unavailable = !m.disponivel;
            const isSelected = m.id === value;
            return (
              <li
                key={m.id}
                role="option"
                aria-selected={isSelected}
                aria-disabled={unavailable}
                className={`stock-select-option${unavailable ? ' unavailable' : ''}${isSelected ? ' selected' : ''}`}
                onClick={() => {
                  if (unavailable) return;
                  onChange(m.id);
                  setOpen(false);
                }}
              >
                <span className={unavailable ? 'stock-out-text' : ''}>
                  {m.codigo} — {m.nome} ({m.unidade})
                </span>
                {unavailable && <span className="stock-out-badge">SEM ESTOQUE</span>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function OrderForm() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [materials, setMaterials] = useState<CatalogMaterial[]>([]);
  const [sectors, setSectors] = useState<any[]>([]);
  const [sector, setSector] = useState(user?.setor_id || '');
  const [items, setItems] = useState([{ material_id: '', quantidade: 1 }]);
  const [obs, setObs] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([apiRequest('/stock/catalog'), api.getSectors()])
      .then(([m, s]) => {
        setMaterials(m.materials || []);
        setSectors(s.sectors || []);
      })
      .catch((e) => setError(e.message));
  }, []);

  const hasAvailable = materials.some((m) => m.disponivel);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    for (const item of items) {
      if (!item.material_id) {
        setError('Selecione todos os materiais do pedido.');
        return;
      }
      const mat = materials.find((m) => m.id === item.material_id);
      if (!mat || !mat.disponivel) {
        setError('Não é possível solicitar material sem estoque ou indisponível.');
        return;
      }
      if (!Number.isFinite(item.quantidade) || item.quantidade <= 0) {
        setError('Informe uma quantidade válida para todos os materiais.');
        return;
      }
      if (mat.unidade !== 'M' && !Number.isInteger(item.quantidade)) {
        setError(`Quantidade deve ser inteira para ${mat.nome} (${mat.unidade}).`);
        return;
      }
    }
    setBusy(true);
    try {
      const r = await apiRequest('/stock/orders', {
        method: 'POST',
        body: JSON.stringify({ setor_id: sector, items, observacao: obs }),
      });
      navigate('/collaborator/tickets/' + r.ticket.id);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="stock-panel stock" onSubmit={handleSubmit}>
      <h2>Pedido de materiais</h2>
      <p>Solicite materiais de informática para seu setor. A T.I. receberá a sua OS.</p>
      {error && (
        <p role="alert" className="stock-error">
          {error}
        </p>
      )}
      <label>
        Setor / Unidade solicitante
        <select required value={sector} onChange={(e) => setSector(e.target.value)}>
          <option value="">Selecione</option>
          {sectors.map((s) => (
            <option key={s.id} value={s.id}>
              {s.nome}
            </option>
          ))}
        </select>
      </label>

      {items.map((item, index) => {
        const selectedMat = materials.find((m) => m.id === item.material_id);
        return (
          <div className="stock-row stock-order-row" key={index}>
            <div className="stock-field-grow">
              <span className="stock-field-label">Material</span>
              <MaterialSelect
                materials={materials}
                value={item.material_id}
                onChange={(material_id) =>
                  setItems(items.map((v, i) => (i === index ? { ...v, material_id } : v)))
                }
              />
            </div>
            <label className="stock-qty-label">
              Quantidade
              <input
                type="number"
                required
                min={selectedMat?.unidade === 'M' ? 0.001 : 1}
                step={selectedMat?.unidade === 'M' ? 0.001 : 1}
                value={item.quantidade}
                onChange={(e) =>
                  setItems(
                    items.map((v, i) =>
                      i === index ? { ...v, quantidade: Number(e.target.value) } : v
                    )
                  )
                }
              />
            </label>
            <button
              type="button"
              disabled={items.length === 1}
              onClick={() => setItems(items.filter((_, i) => i !== index))}
            >
              Remover
            </button>
          </div>
        );
      })}

      <div className="stock-actions-row">
        <button
          type="button"
          onClick={() => setItems([...items, { material_id: '', quantidade: 1 }])}
        >
          + Adicionar Material
        </button>
      </div>

      <label>
        Observações / Justificativa
        <textarea
          value={obs}
          onChange={(e) => setObs(e.target.value)}
          placeholder="Informe a finalidade do pedido, equipamento que necessita de substituição ou outras informações importantes."
        />
      </label>

      <button disabled={busy || !hasAvailable}>
        {busy ? 'Registrando…' : 'Registrar pedido'}
      </button>
      {!hasAvailable && (
        <p>Nenhum material disponível para solicitação no momento.</p>
      )}
    </form>
  );
}

export function OrderDelivery({
  ticketId,
  onComplete,
}: {
  ticketId: string;
  onComplete: () => void;
}) {
  const [data, setData] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () =>
    apiRequest('/stock/orders/' + ticketId)
      .then((r) => {
        setData(r);
        setItems(
          r.items.map((i: any) => ({
            material_id: i.material_id,
            quantidade: r.dispensado_em ? i.entregue : i.solicitado,
          }))
        );
      })
      .catch((e) => setError(e.message));

  useEffect(() => {
    load();
  }, [ticketId]);

  return (
    <section className="stock stock-panel">
      <h2>Materiais solicitados</h2>
      {error && (
        <p role="alert" className="stock-error">
          {error}
        </p>
      )}
      {data && (
        <>
          <div className="stock-table">
            <table>
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Material</th>
                  <th>Solicitado</th>
                  {data.items.some((i: any) => i.saldo !== undefined) && <th>Saldo atual</th>}
                  <th>{data.dispensado_em ? 'Entregue' : 'Quantidade a entregar'}</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((i: any, index: number) => (
                  <tr key={i.material_id}>
                    <td>{i.codigo}</td>
                    <td>{i.nome}</td>
                    <td>
                      {i.solicitado} {i.unidade}
                    </td>
                    {i.saldo !== undefined && (
                      <td>
                        {i.saldo} {i.unidade}
                      </td>
                    )}
                    <td>
                      {data.canComplete && !data.dispensado_em ? (
                        <input
                          aria-label={'Entrega ' + i.nome}
                          type="number"
                          min="0"
                          max={i.solicitado}
                          step={i.unidade === 'M' ? 0.001 : 1}
                          value={items[index]?.quantidade ?? 0}
                          onChange={(e) =>
                            setItems(
                              items.map((v, j) =>
                                j === index ? { ...v, quantidade: Number(e.target.value) } : v
                              )
                            )
                          }
                        />
                      ) : data.dispensado_em ? (
                        i.entregue + ' ' + i.unidade
                      ) : (
                        'Aguardando atendimento'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {data.justificativa && <p>Justificativa: {data.justificativa}</p>}
          {data.canComplete && !data.dispensado_em && (
            <>
              <label>
                Justificativa do atendimento parcial
                <textarea value={reason} onChange={(e) => setReason(e.target.value)} />
              </label>
              <button
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  setError('');
                  try {
                    await apiRequest('/stock/orders/' + ticketId + '/complete', {
                      method: 'POST',
                      body: JSON.stringify({ items, justificativa: reason }),
                    });
                    await load();
                    onComplete();
                  } catch (e: any) {
                    setError(e.message);
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                {busy ? 'Concluindo…' : 'Confirmar entrega e concluir OS'}
              </button>
            </>
          )}
          {!data.canComplete && !data.dispensado_em && (
            <p>O técnico responsável confirmará a entrega ao concluir o pedido.</p>
          )}
        </>
      )}
    </section>
  );
}
