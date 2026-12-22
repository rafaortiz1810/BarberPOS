'use client';

import { useState, useEffect } from 'react';
import { Scissors, Edit2, Check, X, Plus, Trash2, AlertCircle } from 'lucide-react';

type Service = {
  id: number;
  name: string;
  default_price: number;
};

export default function ServicesPage() {
  const [services,    setServices]    = useState<Service[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [fetchError,  setFetchError]  = useState<string | null>(null);
  const [editingId,   setEditingId]   = useState<number | null>(null);
  const [editPrice,   setEditPrice]   = useState('');
  const [editError,   setEditError]   = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newName,     setNewName]     = useState('');
  const [newPrice,    setNewPrice]    = useState('');
  const [addError,    setAddError]    = useState<string | null>(null);
  const [savingAdd,   setSavingAdd]   = useState(false);
  const [deletingId,  setDeletingId]  = useState<number | null>(null);

  const fetchServices = async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const res = await fetch('/api/services');
      if (!res.ok) throw new Error('Error al cargar servicios');
      setServices(await res.json());
    } catch {
      setFetchError('No se pudieron cargar los servicios. Intente de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  // eslint-disable-next-line
  useEffect(() => { fetchServices(); }, []);

  const handleEditClick = (service: Service) => {
    setEditingId(service.id);
    setEditPrice(service.default_price.toString());
    setEditError(null);
  };

  const handleSaveEdit = async (id: number, currentName: string) => {
    setEditError(null);
    const price = parseFloat(editPrice);
    if (isNaN(price) || price < 0) { setEditError('Precio inválido'); return; }

    try {
      const res = await fetch(`/api/services/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: currentName, default_price: price }),
      });
      if (res.ok) {
        setEditingId(null);
        await fetchServices();
      } else {
        const data = await res.json();
        setEditError(data.error || 'Error al actualizar');
      }
    } catch {
      setEditError('Error de conexión al guardar');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('¿Seguro que deseas eliminar este servicio? Esta acción no se puede deshacer.')) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/services/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setServices(prev => prev.filter(s => s.id !== id));
      } else {
        const data = await res.json();
        alert(data.error || 'Error al eliminar el servicio');
      }
    } catch {
      alert('Error de conexión al eliminar');
    } finally {
      setDeletingId(null);
    }
  };

  const handleAdd = async () => {
    if (!newName.trim() || !newPrice) return;
    const price = parseFloat(newPrice);
    if (isNaN(price) || price < 0) { setAddError('Precio inválido'); return; }

    setSavingAdd(true);
    setAddError(null);
    try {
      const res = await fetch('/api/services', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newName.trim(), default_price: price }),
      });
      if (res.ok) {
        setShowAddModal(false);
        setNewName('');
        setNewPrice('');
        await fetchServices();
      } else {
        const data = await res.json();
        setAddError(data.error || 'Error al crear el servicio');
      }
    } catch {
      setAddError('Error de conexión. Intente de nuevo.');
    } finally {
      setSavingAdd(false);
    }
  };

  return (
    <div className="animate-fade-up" style={{ maxWidth: '900px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.75rem', color: 'var(--gold)' }}>
            Gestión de Servicios
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
            Ajusta los precios y agrega nuevos servicios al sistema
          </p>
        </div>
        <button onClick={() => { setShowAddModal(true); setAddError(null); }} className="btn-gold" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Plus size={16} /> Nuevo Servicio
        </button>
      </div>

      {fetchError && (
        <div className="alert-error animate-fade-in" style={{ marginBottom: '1rem' }}>
          <AlertCircle size={16} />
          {fetchError}
          <button onClick={fetchServices} className="btn-ghost" style={{ marginLeft: 'auto', fontSize: '0.8rem', padding: '0.25rem 0.75rem' }}>
            Reintentar
          </button>
        </div>
      )}

      <div className="glass-card" style={{ padding: '1.5rem' }}>
        {loading ? (
          <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem' }}>Cargando servicios...</p>
        ) : services.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem' }}>
            No hay servicios registrados.
          </p>
        ) : (
          <table className="table-base">
            <thead>
              <tr>
                <th>Servicio</th>
                <th>Precio Base</th>
                <th style={{ textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {services.map(s => (
                <tr key={s.id}>
                  <td style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{s.name}</td>
                  <td>
                    {editingId === s.id ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <input
                          type="number"
                          value={editPrice}
                          onChange={e => setEditPrice(e.target.value)}
                          className="input-gold"
                          style={{ width: '130px', padding: '0.25rem 0.5rem' }}
                          min="0"
                          autoFocus
                        />
                        {editError && (
                          <span style={{ fontSize: '0.7rem', color: 'var(--error)' }}>{editError}</span>
                        )}
                      </div>
                    ) : (
                      <span style={{ color: 'var(--gold)' }}>${s.default_price.toLocaleString('es-CO')}</span>
                    )}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    {editingId === s.id ? (
                      <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                        <button
                          onClick={() => handleSaveEdit(s.id, s.name)}
                          style={{ background: 'var(--success)', border: 'none', borderRadius: '6px', padding: '0.35rem 0.6rem', cursor: 'pointer', color: '#000', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.8rem', fontWeight: 600 }}
                        >
                          <Check size={14} /> Guardar
                        </button>
                        <button
                          onClick={() => { setEditingId(null); setEditError(null); }}
                          style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px', padding: '0.35rem 0.6rem', cursor: 'pointer', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center' }}
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                        <button
                          onClick={() => handleEditClick(s)}
                          style={{ background: 'transparent', border: '1px solid var(--gold-border)', borderRadius: '6px', padding: '0.35rem 0.6rem', cursor: 'pointer', color: 'var(--gold)', display: 'flex', alignItems: 'center', transition: 'all 0.15s' }}
                          title="Editar precio"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          onClick={() => handleDelete(s.id)}
                          disabled={deletingId === s.id}
                          style={{ background: 'transparent', border: '1px solid rgba(224,92,92,0.3)', borderRadius: '6px', padding: '0.35rem 0.6rem', cursor: 'pointer', color: 'var(--error)', display: 'flex', alignItems: 'center', transition: 'all 0.15s', opacity: deletingId === s.id ? 0.5 : 1 }}
                          title="Eliminar servicio"
                        >
                          {deletingId === s.id ? '...' : <Trash2 size={14} />}
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showAddModal && (
        <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.3rem', color: 'var(--gold)', marginBottom: '1.5rem' }}>
              Agregar Nuevo Servicio
            </h2>

            {addError && (
              <div className="alert-error animate-fade-in" style={{ marginBottom: '1rem' }}>
                <span>⚠️</span> {addError}
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block', marginBottom: '0.4rem' }}>
                  Nombre del Servicio
                </label>
                <input
                  type="text"
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
                  className="input-gold"
                  placeholder="Ej. Corte de cabello"
                  autoFocus
                />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block', marginBottom: '0.4rem' }}>
                  Precio Base ($)
                </label>
                <input
                  type="number"
                  value={newPrice}
                  onChange={e => setNewPrice(e.target.value)}
                  className="input-gold"
                  placeholder="Ej. 18000"
                  min="0"
                />
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.5rem' }}>
              <button onClick={() => { setShowAddModal(false); setAddError(null); }} className="btn-ghost" style={{ flex: 1 }}>
                Cancelar
              </button>
              <button
                onClick={handleAdd}
                className="btn-gold"
                style={{ flex: 1 }}
                disabled={!newName.trim() || !newPrice || savingAdd}
              >
                {savingAdd ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
