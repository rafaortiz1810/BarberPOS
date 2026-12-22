"use client";

import { useState } from "react";
import { Package, AlertTriangle, Plus, Edit2, Trash2, Check, X, Save, Tag } from "lucide-react";
import { addProduct, updateProduct, deleteProduct, renameBrand, deleteBrand } from "./actions";


type Product = {
  id: number;
  name: string;
  brand: string;
  price: number;
  stock: number;
};

export default function InventoryClient({ initialProducts }: { initialProducts: Product[] }) {
  const [products, setProducts] = useState(initialProducts);

  // --- Full product edit modal ---
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editForm, setEditForm] = useState({ name: "", brand: "", price: 0, stock: 0 });
  const [saving, setSaving] = useState(false);

  // --- Delete confirmation ---
  const [deletingId, setDeletingId] = useState<number | null>(null);

  // --- Add new product ---
  const [isAdding, setIsAdding] = useState(false);
  const [newProduct, setNewProduct] = useState({ name: "", brand: "", price: 0, stock: 0 });

  // --- Brand management ---
  const [showBrandManager, setShowBrandManager] = useState(false);
  const [renamingBrand, setRenamingBrand] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [deletingBrand, setDeletingBrand] = useState<string | null>(null);
  const [newBrandName, setNewBrandName] = useState("");
  // Extra brands created independently (no products yet)
  const [emptyBrands, setEmptyBrands] = useState<string[]>([]);



  const outOfStock = products.filter(p => p.stock === 0).length;
  const lowStock   = products.filter(p => p.stock > 0 && p.stock < 5).length;
  const productBrands = [...new Set(products.map(p => p.brand))];
  const allBrands  = [...new Set([...productBrands, ...emptyBrands])].sort();


  // ── Full product edit handlers ────────────────────────────────────────
  const openEditModal = (p: Product) => {
    setEditingProduct(p);
    setEditForm({ name: p.name, brand: p.brand, price: p.price, stock: p.stock });
  };

  const closeEditModal = () => setEditingProduct(null);

  const handleSaveFullEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    setSaving(true);
    const updated = { name: editForm.name, brand: editForm.brand, price: editForm.price, stock: editForm.stock };
    setProducts(products.map(p => p.id === editingProduct.id ? { ...p, ...updated } : p));
    setEditingProduct(null);
    await updateProduct(editingProduct.id, updated);
    setSaving(false);
  };

  // ── Delete handlers ───────────────────────────────────────────────────
  const confirmDelete = async (id: number) => {
    setProducts(products.filter(p => p.id !== id));
    setDeletingId(null);
    await deleteProduct(id);
  };

  // ── Add product handler ───────────────────────────────────────────────
  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProduct.name || !newProduct.brand) return;
    await addProduct({ name: newProduct.name, brand: newProduct.brand, price: newProduct.price, stock: newProduct.stock });
    setIsAdding(false);
    setNewProduct({ name: "", brand: "", price: 0, stock: 0 });
    window.location.reload();
  };

  // ── Brand management handlers ─────────────────────────────────────────
  const handleAddEmptyBrand = () => {
    const trimmed = newBrandName.trim();
    if (!trimmed || allBrands.includes(trimmed)) return;
    setEmptyBrands(prev => [...prev, trimmed]);
    setNewBrandName("");
  };

  const handleRenameBrand = async (oldName: string) => {
    const trimmed = renameValue.trim();
    if (!trimmed || trimmed === oldName) { setRenamingBrand(null); return; }
    // Optimistic update for products
    setProducts(products.map(p => p.brand === oldName ? { ...p, brand: trimmed } : p));
    // Update emptyBrands if it was there
    setEmptyBrands(prev => prev.map(b => b === oldName ? trimmed : b));
    setRenamingBrand(null);
    await renameBrand(oldName, trimmed);
  };

  const handleDeleteBrand = async (brandName: string) => {
    const hasProducts = products.some(p => p.brand === brandName);
    if (hasProducts) {
      // Delete all products of this brand optimistically
      setProducts(products.filter(p => p.brand !== brandName));
      await deleteBrand(brandName);
    } else {
      // Empty brand — just remove from local list
      setEmptyBrands(prev => prev.filter(b => b !== brandName));
    }
    setDeletingBrand(null);
  };



  return (
    <div className="animate-fade-up" style={{ maxWidth: '1100px', margin: '0 auto' }}>

      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.75rem', color: 'var(--gold)' }}>Inventario</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{products.length} productos · {allBrands.length} marcas</p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          {outOfStock > 0 && <span className="badge badge-red">⚠️ {outOfStock} agotados</span>}
          {lowStock   > 0 && <span className="badge badge-gold">🔔 {lowStock} stock bajo</span>}
          <button
            className="btn-ghost"
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1rem', fontSize: '0.9rem' }}
            onClick={() => { setShowBrandManager(v => !v); setIsAdding(false); }}
          >
            <Tag size={15} /> Marcas
          </button>
          <button className="btn-gold" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1rem', fontSize: '0.9rem' }} onClick={() => { setIsAdding(true); setShowBrandManager(false); }}>
            <Plus size={16} /> Agregar Producto
          </button>
        </div>

      </div>

      {/* ── Brand manager panel ──────────────────────────────────────────── */}
      {showBrandManager && (
        <div className="glass-card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
          <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.25rem', color: 'var(--gold)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Tag size={18} /> Gestionar Marcas
          </h2>

          {/* Add new brand */}
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', marginBottom: '1.25rem' }}>
            <input
              type="text"
              className="input-gold"
              placeholder="Nueva marca..."
              value={newBrandName}
              onChange={e => setNewBrandName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), handleAddEmptyBrand())}
              style={{ padding: '0.4rem 0.75rem', flex: 1, maxWidth: '280px' }}
            />
            <button
              type="button"
              className="btn-gold"
              onClick={handleAddEmptyBrand}
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.4rem 0.9rem', fontSize: '0.85rem' }}
            >
              <Plus size={14} /> Añadir
            </button>
          </div>

          {/* Brand list */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {allBrands.length === 0 && (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No hay marcas registradas.</p>
            )}
            {allBrands.map(brand => {
              const count = products.filter(p => p.brand === brand).length;
              return (
                <div key={brand} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.5rem 0.75rem', borderRadius: '6px', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--gold-border)' }}>
                  {renamingBrand === brand ? (
                    <>
                      <input
                        type="text"
                        className="input-gold"
                        value={renameValue}
                        onChange={e => setRenameValue(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleRenameBrand(brand); } if (e.key === 'Escape') setRenamingBrand(null); }}
                        style={{ padding: '0.25rem 0.5rem', flex: 1 }}
                        autoFocus
                      />
                      <button onClick={() => handleRenameBrand(brand)} style={{ color: 'var(--success)', background: 'none', border: 'none', cursor: 'pointer' }} title="Guardar"><Check size={15} /></button>
                      <button onClick={() => setRenamingBrand(null)} style={{ color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer' }} title="Cancelar"><X size={15} /></button>
                    </>
                  ) : deletingBrand === brand ? (
                    <>
                      <span style={{ flex: 1, color: 'var(--error)', fontSize: '0.85rem' }}>
                        {count > 0
                          ? `¿Eliminar "${brand}" y sus ${count} producto(s)?`
                          : `¿Eliminar marca "${brand}"?`}
                      </span>
                      <button onClick={() => handleDeleteBrand(brand)} style={{ color: 'var(--error)', background: 'none', border: 'none', cursor: 'pointer' }} title="Confirmar"><Check size={15} /></button>
                      <button onClick={() => setDeletingBrand(null)} style={{ color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer' }} title="Cancelar"><X size={15} /></button>
                    </>
                  ) : (
                    <>
                      <Package size={15} color="var(--gold)" />
                      <span style={{ flex: 1, color: 'var(--text-primary)', fontWeight: 500 }}>{brand}</span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{count} producto{count !== 1 ? 's' : ''}</span>
                      <button onClick={() => { setRenamingBrand(brand); setRenameValue(brand); }} style={{ color: 'var(--gold)', background: 'none', border: 'none', cursor: 'pointer' }} title="Renombrar marca"><Edit2 size={14} /></button>
                      <button onClick={() => setDeletingBrand(brand)} style={{ color: 'var(--error)', background: 'none', border: 'none', cursor: 'pointer' }} title="Eliminar marca"><Trash2 size={14} /></button>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Add product form ─────────────────────────────────────────────── */}
      {isAdding && (
        <div className="glass-card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
          <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.25rem', color: 'var(--gold)', marginBottom: '1rem' }}>Nuevo Producto</h2>
          <form onSubmit={handleAddSubmit} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr auto', gap: '1rem', alignItems: 'end' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Nombre</label>
              <input type="text" className="input-gold" value={newProduct.name} onChange={e => setNewProduct({...newProduct, name: e.target.value})} required style={{ padding: '0.5rem' }} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Marca</label>
              <input
                type="text"
                className="input-gold"
                list="brands-datalist"
                value={newProduct.brand}
                onChange={e => setNewProduct({...newProduct, brand: e.target.value})}
                required
                style={{ padding: '0.5rem' }}
              />
              <datalist id="brands-datalist">
                {allBrands.map(b => <option key={b} value={b} />)}
              </datalist>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Precio</label>
              <input type="number" className="input-gold" value={newProduct.price} onChange={e => setNewProduct({...newProduct, price: Number(e.target.value)})} required min={0} style={{ padding: '0.5rem' }} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Stock Inicial</label>
              <input type="number" className="input-gold" value={newProduct.stock} onChange={e => setNewProduct({...newProduct, stock: Number(e.target.value)})} required min={0} style={{ padding: '0.5rem' }} />
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="button" className="btn-ghost" onClick={() => setIsAdding(false)} style={{ padding: '0.5rem' }}>Cancelar</button>
              <button type="submit" className="btn-gold" style={{ padding: '0.5rem 1rem' }}>Guardar</button>
            </div>
          </form>
        </div>
      )}


      {/* ── Product tables by brand ──────────────────────────────────────── */}
      {allBrands.map(brand => {
        const brandProducts = products.filter(p => p.brand === brand);
        return (
          <div key={brand} className="glass-card" style={{ overflow: 'hidden', marginBottom: '1.25rem' }}>
            <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid var(--gold-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.1rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Package size={18} color="var(--gold)" />
                {brand}
              </h2>
              <span className="badge badge-gray">{brandProducts.length} items</span>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="table-base">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th style={{ textAlign: 'right' }}>Precio</th>
                    <th style={{ textAlign: 'right' }}>Stock</th>
                    <th style={{ textAlign: 'center' }}>Estado</th>
                    <th style={{ textAlign: 'center' }}>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {brandProducts.map(p => (
                    <tr key={p.id}>
                      <td style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{p.name}</td>
                      <td style={{ textAlign: 'right' }}>${p.price.toLocaleString('es-CO')}</td>
                      <td style={{ textAlign: 'right', fontWeight: 700, color: p.stock === 0 ? 'var(--error)' : p.stock < 5 ? 'var(--warning)' : 'var(--text-primary)' }}>
                        {p.stock}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        {p.stock === 0 ? (
                          <span className="badge badge-red"><AlertTriangle size={10} /> Agotado</span>
                        ) : p.stock < 5 ? (
                          <span className="badge badge-gold"><AlertTriangle size={10} /> Bajo</span>
                        ) : (
                          <span className="badge badge-green">Normal</span>
                        )}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        {deletingId === p.id ? (
                          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center', alignItems: 'center' }}>
                            <span style={{ fontSize: '0.72rem', color: 'var(--error)', whiteSpace: 'nowrap' }}>¿Eliminar?</span>
                            <button onClick={() => confirmDelete(p.id)} style={{ color: 'var(--error)', background: 'none', border: 'none', cursor: 'pointer' }} title="Confirmar"><Check size={15} /></button>
                            <button onClick={() => setDeletingId(null)} style={{ color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer' }} title="Cancelar"><X size={15} /></button>
                          </div>
                        ) : (
                          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                            <button onClick={() => openEditModal(p)} style={{ color: 'var(--gold)', background: 'none', border: 'none', cursor: 'pointer' }} title="Editar producto">
                              <Edit2 size={16} />
                            </button>
                            <button onClick={() => setDeletingId(p.id)} style={{ color: 'var(--error)', background: 'none', border: 'none', cursor: 'pointer' }} title="Eliminar producto">
                              <Trash2 size={16} />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}

      {/* ── Full edit modal ──────────────────────────────────────────────── */}
      {editingProduct && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(4px)' }}
          onClick={closeEditModal}
        >
          <div className="glass-card" style={{ padding: '2rem', minWidth: '340px', maxWidth: '460px', width: '90%' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.25rem', color: 'var(--gold)' }}>Editar Producto</h2>
              <button onClick={closeEditModal} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}><X size={20} /></button>
            </div>

            <form onSubmit={handleSaveFullEdit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Nombre</label>
                <input type="text" className="input-gold" value={editForm.name} onChange={e => setEditForm({...editForm, name: e.target.value})} required style={{ padding: '0.5rem', width: '100%' }} autoFocus />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Marca</label>
                <input type="text" className="input-gold" value={editForm.brand} onChange={e => setEditForm({...editForm, brand: e.target.value})} required style={{ padding: '0.5rem', width: '100%' }} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Precio ($)</label>
                  <input type="number" className="input-gold" value={editForm.price} onChange={e => setEditForm({...editForm, price: Number(e.target.value)})} required min={0} style={{ padding: '0.5rem', width: '100%' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Stock</label>
                  <input type="number" className="input-gold" value={editForm.stock} onChange={e => setEditForm({...editForm, stock: Number(e.target.value)})} required min={0} style={{ padding: '0.5rem', width: '100%' }} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                <button type="button" className="btn-ghost" onClick={closeEditModal} style={{ padding: '0.5rem 1rem' }}>Cancelar</button>
                <button type="submit" className="btn-gold" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1.25rem' }} disabled={saving}>
                  <Save size={15} /> Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
