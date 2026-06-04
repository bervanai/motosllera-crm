import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/router'
import { supabase } from '../lib/supabaseClient'

// ─── DATOS DEMO ──────────────────────────────────────────────────────────────
const MOTOS_DEMO = [
  { id:'1', marca:'Yamaha', modelo:'MT-07', año:2022, km:8500, precio_compra:6800, precio_venta:8799, estado:'disponible', color:'Gris Oscuro', descripcion:'ITV pasada, revisión reciente', foto_url:null },
  { id:'2', marca:'Honda', modelo:'CB 500 F', año:2023, km:1200, precio_compra:5200, precio_venta:6999, estado:'disponible', color:'Rojo', descripcion:'Garantía de fábrica vigente', foto_url:null },
  { id:'3', marca:'KTM', modelo:'Duke 390', año:2021, km:14300, precio_compra:3800, precio_venta:4999, estado:'reservada', color:'Naranja KTM', descripcion:'Cliente interesado, pendiente de financiación', foto_url:null },
  { id:'4', marca:'Kawasaki', modelo:'Z400', año:2022, km:6700, precio_compra:4100, precio_venta:5299, estado:'disponible', color:'Verde Kawasaki', descripcion:'', foto_url:null },
  { id:'5', marca:'Peugeot', modelo:'Pulsion 125', año:2023, km:320, precio_compra:2900, precio_venta:3799, estado:'disponible', color:'Blanco', descripcion:'Oferta esta semana', foto_url:null },
  { id:'6', marca:'Yamaha', modelo:'NMAX 125', año:2022, km:4100, precio_compra:3100, precio_venta:4099, estado:'vendida', color:'Azul', descripcion:'', foto_url:null },
]

// ─── CONSTANTES ──────────────────────────────────────────────────────────────
const MARCAS = ['Honda','Yamaha','Kawasaki','Suzuki','Ducati','BMW','KTM','Triumph','Aprilia','Harley-Davidson','Royal Enfield','Kymco','Peugeot','Piaggio','Vespa','Benelli','Cfmoto','Otra']
const ESTADOS = { disponible:'Disponible', reservada:'Reservada', vendida:'Vendida' }
const ESTADO_COLOR = { disponible:'#22c55e', reservada:'#f59e0b', vendida:'#525252' }
const ESTADO_BG = { disponible:'rgba(34,197,94,0.12)', reservada:'rgba(245,158,11,0.12)', vendida:'rgba(82,82,82,0.12)' }

const FORM_VACIO = {
  marca:'', modelo:'', año: new Date().getFullYear(), km:0,
  precio_compra:'', precio_venta:'', estado:'disponible', color:'', descripcion:''
}

// ─── COMPONENTE PRINCIPAL ─────────────────────────────────────────────────────
const LEAD_ESTADOS = { nuevo:'Nuevo', contactado:'Contactado', negociando:'Negociando', cerrado:'Cerrado', perdido:'Perdido' }
const LEAD_COLOR = { nuevo:'#f59e0b', contactado:'#3b82f6', negociando:'#8b5cf6', cerrado:'#22c55e', perdido:'#525252' }
const LEAD_BG = { nuevo:'rgba(245,158,11,0.12)', contactado:'rgba(59,130,246,0.12)', negociando:'rgba(139,92,246,0.12)', cerrado:'rgba(34,197,94,0.12)', perdido:'rgba(82,82,82,0.12)' }

export default function Dashboard() {
  const router = useRouter()
  const [user, setUser] = useState(null)
  const [motos, setMotos] = useState([])
  const [loading, setLoading] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [eliminando, setEliminando] = useState(null)
  const [seccion, setSeccion] = useState('inventario')
  const [leads, setLeads] = useState([])
  const [loadingLeads, setLoadingLeads] = useState(false)

  // Modal
  const [modal, setModal] = useState(false)
  const [modoEditar, setModoEditar] = useState(false)
  const [motoActual, setMotoActual] = useState(null)
  const [form, setForm] = useState(FORM_VACIO)
  const [foto, setFoto] = useState(null)
  const [fotoPreview, setFotoPreview] = useState(null)
  const [fotoError, setFotoError] = useState('')
  const inputFoto = useRef()

  // Filtros
  const [filtroEstado, setFiltroEstado] = useState('')
  const [filtroMarca, setFiltroMarca] = useState('')
  const [busqueda, setBusqueda] = useState('')

  // Confirmar borrar
  const [confirmarId, setConfirmarId] = useState(null)

  // Toast
  const [toast, setToast] = useState(null)

  // ─── AUTH ─────────────────────────────────────────────────────────────────

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) { router.push('/'); return }
      setUser(session.user)
      cargarMotos()
      cargarLeads()
    })
  }, [])

  const cerrarSesion = async () => {
    await supabase.auth.signOut()
    router.push('/')
  }

  // ─── DATOS ────────────────────────────────────────────────────────────────
  const cargarMotos = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('motos')
      .select('*')
      .order('created_at', { ascending: false })
    if (!error) setMotos(data || [])
    setLoading(false)
  }

  const cargarLeads = async () => {
    setLoadingLeads(true)
    const { data, error } = await supabase.from('leads').select('*').order('created_at', { ascending: false })
    if (!error) setLeads(data || [])
    setLoadingLeads(false)
  }

  const actualizarEstadoLead = async (id, estado) => {
    await supabase.from('leads').update({ estado }).eq('id', id)
    setLeads(prev => prev.map(l => l.id === id ? { ...l, estado } : l))
  }

  const eliminarLead = async (id) => {
    await supabase.from('leads').delete().eq('id', id)
    setLeads(prev => prev.filter(l => l.id !== id))
    mostrarToast('🗑️ Lead eliminado')
  }

  const motosFiltradas = motos.filter(m => {
    const matchEstado = !filtroEstado || m.estado === filtroEstado
    const matchMarca = !filtroMarca || m.marca === filtroMarca
    const matchBusqueda = !busqueda || `${m.marca} ${m.modelo}`.toLowerCase().includes(busqueda.toLowerCase())
    return matchEstado && matchMarca && matchBusqueda
  })

  const marcasDisponibles = [...new Set(motos.map(m => m.marca))].sort()

  // ─── FOTO ─────────────────────────────────────────────────────────────────
  const handleFoto = (e) => {
    const file = e.target.files[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024) { setFotoError('La foto no puede superar 5MB'); return }
    setFotoError('')
    setFoto(file)
    setFotoPreview(URL.createObjectURL(file))
  }

  const subirFoto = async (motoId) => {
    if (!foto) return null
    const ext = foto.name.split('.').pop()
    const path = `${motoId}/principal.${ext}`
    const { error } = await supabase.storage.from('fotos-motos').upload(path, foto, { upsert: true })
    if (error) return null
    const { data } = supabase.storage.from('fotos-motos').getPublicUrl(path)
    return data.publicUrl
  }

  // ─── GUARDAR MOTO ─────────────────────────────────────────────────────────
  const handleGuardar = async (e) => {
    e.preventDefault()
    if (!form.marca || !form.modelo) return
    setGuardando(true)

    const payload = {
      marca: form.marca, modelo: form.modelo,
      año: parseInt(form.año) || null, km: parseInt(form.km) || 0,
      precio_compra: parseFloat(form.precio_compra) || null,
      precio_venta: parseFloat(form.precio_venta) || null,
      estado: form.estado, color: form.color, descripcion: form.descripcion,
    }

    if (modoEditar && motoActual) {
      const { data, error } = await supabase.from('motos').update(payload).eq('id', motoActual.id).select().single()
      if (!error && data) {
        if (foto) { const url = await subirFoto(data.id); if (url) await supabase.from('motos').update({ foto_url: url }).eq('id', data.id) }
        mostrarToast('✅ Moto actualizada correctamente')
      }
    } else {
      const { data, error } = await supabase.from('motos').insert(payload).select().single()
      if (!error && data) {
        if (foto) { const url = await subirFoto(data.id); if (url) await supabase.from('motos').update({ foto_url: url }).eq('id', data.id) }
        mostrarToast('✅ Moto añadida correctamente')
      }
    }

    setGuardando(false)
    cerrarModal()
    cargarMotos()
  }

  // ─── ELIMINAR MOTO ────────────────────────────────────────────────────────
  const handleEliminar = async (id) => {
    setEliminando(id)
    await supabase.storage.from('fotos-motos').remove([`${id}/principal.jpg`, `${id}/principal.png`, `${id}/principal.webp`])
    const { error } = await supabase.from('motos').delete().eq('id', id)
    if (!error) { mostrarToast('🗑️ Moto eliminada'); setMotos(prev => prev.filter(m => m.id !== id)) }
    setEliminando(null)
    setConfirmarId(null)
  }

  // ─── MODAL ────────────────────────────────────────────────────────────────
  const abrirNueva = () => {
    setModoEditar(false)
    setMotoActual(null)
    setForm(FORM_VACIO)
    setFoto(null)
    setFotoPreview(null)
    setFotoError('')
    setModal(true)
  }

  const abrirEditar = (moto) => {
    setModoEditar(true)
    setMotoActual(moto)
    setForm({
      marca: moto.marca || '',
      modelo: moto.modelo || '',
      año: moto.año || new Date().getFullYear(),
      km: moto.km || 0,
      precio_compra: moto.precio_compra || '',
      precio_venta: moto.precio_venta || '',
      estado: moto.estado || 'disponible',
      color: moto.color || '',
      descripcion: moto.descripcion || '',
    })
    setFoto(null)
    setFotoPreview(moto.foto_url || null)
    setFotoError('')
    setModal(true)
  }

  const cerrarModal = () => {
    setModal(false)
    setMotoActual(null)
    setForm(FORM_VACIO)
    setFoto(null)
    setFotoPreview(null)
  }

  const setF = (k, v) => setForm(f => ({ ...f, [k]: v }))

  // ─── TOAST ────────────────────────────────────────────────────────────────
  const mostrarToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(null), 3000)
  }

  // ─── KPIs ─────────────────────────────────────────────────────────────────
  const kpis = {
    total: motos.length,
    disponibles: motos.filter(m => m.estado === 'disponible').length,
    reservadas: motos.filter(m => m.estado === 'reservada').length,
    vendidas: motos.filter(m => m.estado === 'vendida').length,
    valorStock: motos.filter(m => m.estado !== 'vendida').reduce((s, m) => s + (m.precio_venta || 0), 0),
    beneficioPotencial: motos.filter(m => m.estado !== 'vendida').reduce((s, m) => s + ((m.precio_venta || 0) - (m.precio_compra || 0)), 0),
  }

  // ─── RENDER ───────────────────────────────────────────────────────────────
  return (
    <div style={s.layout}>
      {/* GRID BG */}
      <div style={s.gridBg} />

      {/* SIDEBAR */}
      <aside style={s.sidebar}>
        <div style={s.sidebarTop}>
          <div style={s.hex}>🏍</div>
          <div className="bebas" style={s.brandName}>MotosLlera</div>
          <div className="mono" style={s.brandSub}>PANEL CRM</div>
        </div>

        <nav style={s.nav}>
          <div style={s.navLabel} className="mono">MENÚ</div>
          <div onClick={() => setSeccion('inventario')} style={{...s.navItem, ...(seccion==='inventario' ? s.navActive : {})}}>📦 Inventario</div>
          <div onClick={() => setSeccion('leads')} style={{...s.navItem, ...(seccion==='leads' ? s.navActive : {})}}>
            👥 Leads
            {leads.filter(l => l.estado === 'nuevo').length > 0 && (
              <span style={{marginLeft:8,background:'var(--orange)',color:'#000',borderRadius:10,padding:'1px 7px',fontSize:10,fontWeight:700}}>
                {leads.filter(l => l.estado === 'nuevo').length}
              </span>
            )}
          </div>
        </nav>

        <div style={s.sidebarBottom}>
          <div style={s.userInfo}>
            <div style={s.avatar}>{user?.email?.[0]?.toUpperCase() || 'A'}</div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>
                {user?.email?.split('@')[0] || 'Admin'}
              </div>
              <div className="mono" style={{ fontSize: 10, color: 'var(--text3)' }}>Administrador</div>
            </div>
          </div>
          <button onClick={cerrarSesion} style={s.logoutBtn}>Cerrar sesión</button>
        </div>
      </aside>

      {/* MAIN */}
      <main style={s.main}>
        {/* TOPBAR */}
        <div style={s.topbar}>
          <div>
            <div className="bebas" style={s.pageTitle}>
              {seccion === 'inventario' ? <>Inventario de <span style={{ color: 'var(--orange)' }}>Motos</span></> : <>Leads de <span style={{ color: 'var(--orange)' }}>Clientes</span></>}
            </div>
            <div className="mono" style={s.pageDate}>
              <span style={s.dot}></span>
              {new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}
            </div>
          </div>
          {seccion === 'inventario' && <button onClick={abrirNueva} style={s.btnPrimary}>+ Nueva Moto</button>}
          {seccion === 'leads' && <button onClick={cargarLeads} style={s.btnPrimary}>↻ Actualizar</button>}
        </div>

        <div style={s.content}>
          {seccion === 'leads' ? (
            <LeadsSection leads={leads} loading={loadingLeads} onEstado={actualizarEstadoLead} onEliminar={eliminarLead} />
          ) : (<>
          {/* KPIs */}
          <div style={s.kpiGrid}>
            <KpiCard label="Total en stock" value={kpis.total} color="var(--orange)" sub={`${kpis.disponibles} disp. · ${kpis.reservadas} res.`} />
            <KpiCard label="Valor del stock" value={`${kpis.valorStock.toLocaleString('es-ES')}€`} color="var(--blue)" sub="Precio venta total" />
            <KpiCard label="Beneficio potencial" value={`${kpis.beneficioPotencial.toLocaleString('es-ES')}€`} color="var(--green)" sub="Si se vende todo" />
            <KpiCard label="Motos vendidas" value={kpis.vendidas} color="var(--text3)" sub="Histórico total" />
          </div>

          {/* FILTROS */}
          <div style={s.filtros}>
            <div style={s.searchWrap}>
              <span style={s.searchIcon}>🔍</span>
              <input
                style={s.searchInput}
                placeholder="Buscar marca o modelo..."
                value={busqueda}
                onChange={e => setBusqueda(e.target.value)}
              />
            </div>
            <select style={s.select} value={filtroEstado} onChange={e => setFiltroEstado(e.target.value)}>
              <option value="">Todos los estados</option>
              <option value="disponible">Disponible</option>
              <option value="reservada">Reservada</option>
              <option value="vendida">Vendida</option>
            </select>
            <select style={s.select} value={filtroMarca} onChange={e => setFiltroMarca(e.target.value)}>
              <option value="">Todas las marcas</option>
              {marcasDisponibles.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
            <div className="mono" style={{ fontSize: 11, color: 'var(--text3)', alignSelf: 'center', marginLeft: 'auto' }}>
              {motosFiltradas.length} moto{motosFiltradas.length !== 1 ? 's' : ''}
            </div>
          </div>

          {/* TABLA */}
          {loading ? (
            <div style={s.empty}>
              <div style={{ fontSize: 40, marginBottom: 12 }}>⏳</div>
              <div className="mono" style={{ color: 'var(--text3)', fontSize: 13 }}>Cargando inventario...</div>
            </div>
          ) : motosFiltradas.length === 0 ? (
            <div style={s.empty}>
              <div style={{ fontSize: 48, marginBottom: 16, opacity: 0.4 }}>🏍️</div>
              <div style={{ color: 'var(--text3)' }}>No hay motos con esos filtros</div>
              <button onClick={abrirNueva} style={{ ...s.btnPrimary, marginTop: 20 }}>+ Añadir primera moto</button>
            </div>
          ) : (
            <div style={s.tableCard}>
              <div style={{ overflowX: 'auto' }}>
                <table style={s.table}>
                  <thead>
                    <tr>
                      {['Foto','Marca / Modelo','Año','Kilómetros','P. Compra','P. Venta','Margen','Estado','Acciones'].map(h => (
                        <th key={h} style={s.th} className="mono">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {motosFiltradas.map(moto => {
                      const margen = (moto.precio_venta || 0) - (moto.precio_compra || 0)
                      return (
                        <tr key={moto.id} style={s.tr}>
                          {/* FOTO */}
                          <td style={s.td}>
                            <div style={s.fotoThumb}>
                              {moto.foto_url
                                ? <img src={moto.foto_url} alt={moto.modelo} style={s.fotoImg} />
                                : <span style={{ fontSize: 22, opacity: 0.4 }}>🏍️</span>
                              }
                            </div>
                          </td>
                          {/* MARCA/MODELO */}
                          <td style={s.td}>
                            <div style={{ fontWeight: 700, color: 'var(--text)', fontSize: 15 }}>{moto.marca} {moto.modelo}</div>
                            {moto.color && <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 2 }}>{moto.color}</div>}
                          </td>
                          {/* AÑO */}
                          <td style={{ ...s.td, ...s.mono }}>{moto.año || '—'}</td>
                          {/* KM */}
                          <td style={{ ...s.td, ...s.mono }}>{moto.km != null ? `${moto.km.toLocaleString('es-ES')} km` : '—'}</td>
                          {/* PRECIO COMPRA */}
                          <td style={{ ...s.td, ...s.mono, color: 'var(--text3)' }}>
                            {moto.precio_compra ? `${Number(moto.precio_compra).toLocaleString('es-ES')}€` : '—'}
                          </td>
                          {/* PRECIO VENTA */}
                          <td style={{ ...s.td, ...s.mono, color: 'var(--orange)', fontWeight: 700 }}>
                            {moto.precio_venta ? `${Number(moto.precio_venta).toLocaleString('es-ES')}€` : '—'}
                          </td>
                          {/* MARGEN */}
                          <td style={{ ...s.td, ...s.mono, color: margen >= 0 ? 'var(--green)' : 'var(--red)', fontWeight: 700 }}>
                            {moto.precio_venta && moto.precio_compra ? `+${margen.toLocaleString('es-ES')}€` : '—'}
                          </td>
                          {/* ESTADO */}
                          <td style={s.td}>
                            <span style={{
                              ...s.badge,
                              background: ESTADO_BG[moto.estado],
                              color: ESTADO_COLOR[moto.estado],
                            }}>
                              {ESTADOS[moto.estado]}
                            </span>
                          </td>
                          {/* ACCIONES */}
                          <td style={s.td}>
                            <div style={{ display: 'flex', gap: 6 }}>
                              <button onClick={() => abrirEditar(moto)} style={s.btnEdit} title="Editar">✏️</button>
                              {confirmarId === moto.id ? (
                                <>
                                  <button
                                    onClick={() => handleEliminar(moto.id)}
                                    style={s.btnDanger}
                                    disabled={eliminando === moto.id}
                                  >
                                    {eliminando === moto.id ? '...' : '¿Seguro?'}
                                  </button>
                                  <button onClick={() => setConfirmarId(null)} style={s.btnEdit}>✕</button>
                                </>
                              ) : (
                                <button onClick={() => setConfirmarId(moto.id)} style={s.btnDelete} title="Eliminar">🗑️</button>
                              )}
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          </>)}
        </div>
      </main>

      {/* MODAL */}
      {modal && (
        <div style={s.overlay} onClick={e => e.target === e.currentTarget && cerrarModal()}>
          <div style={s.modal}>
            <div style={s.modalHeader}>
              <div className="bebas" style={s.modalTitle}>
                {modoEditar ? 'Editar Moto' : 'Nueva Moto'}
              </div>
              <button onClick={cerrarModal} style={s.closeBtn}>✕</button>
            </div>

            <form onSubmit={handleGuardar}>
              <div style={s.modalBody}>
                {/* FOTO */}
                <div style={s.fotoZone} onClick={() => inputFoto.current?.click()}>
                  {fotoPreview
                    ? <img src={fotoPreview} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    : <div style={{ textAlign: 'center' }}>
                        <div style={{ fontSize: 32, marginBottom: 8 }}>📷</div>
                        <div style={{ fontSize: 12, color: 'var(--text3)' }}>Haz clic para subir foto</div>
                        <div className="mono" style={{ fontSize: 10, color: 'var(--text3)', marginTop: 4 }}>Max 5MB · JPG, PNG, WEBP</div>
                      </div>
                  }
                  <input ref={inputFoto} type="file" accept="image/*" onChange={handleFoto} style={{ display: 'none' }} />
                </div>
                {fotoError && <div style={{ color: 'var(--red)', fontSize: 12, marginTop: 4 }}>{fotoError}</div>}
                {fotoPreview && <button type="button" onClick={() => { setFoto(null); setFotoPreview(null) }} style={{ ...s.btnEdit, fontSize: 11, marginTop: 6 }}>Quitar foto</button>}

                {/* CAMPOS */}
                <div style={s.formGrid}>
                  <FormField label="MARCA *">
                    <select style={s.formInput} value={form.marca} onChange={e => setF('marca', e.target.value)} required>
                      <option value="">Seleccionar marca</option>
                      {MARCAS.map(m => <option key={m} value={m}>{m}</option>)}
                    </select>
                  </FormField>

                  <FormField label="MODELO *">
                    <input style={s.formInput} value={form.modelo} onChange={e => setF('modelo', e.target.value)} placeholder="MT-07, CB 500 F..." required />
                  </FormField>

                  <FormField label="AÑO">
                    <input style={s.formInput} type="number" value={form.año} onChange={e => setF('año', e.target.value)} min="1950" max="2030" />
                  </FormField>

                  <FormField label="KILÓMETROS">
                    <input style={s.formInput} type="number" value={form.km} onChange={e => setF('km', e.target.value)} min="0" placeholder="0" />
                  </FormField>

                  <FormField label="PRECIO COMPRA (€)">
                    <input style={s.formInput} type="number" step="0.01" value={form.precio_compra} onChange={e => setF('precio_compra', e.target.value)} placeholder="5000" />
                  </FormField>

                  <FormField label="PRECIO VENTA (€)">
                    <input style={s.formInput} type="number" step="0.01" value={form.precio_venta} onChange={e => setF('precio_venta', e.target.value)} placeholder="7500" />
                  </FormField>

                  <FormField label="COLOR">
                    <input style={s.formInput} value={form.color} onChange={e => setF('color', e.target.value)} placeholder="Rojo, Negro mate..." />
                  </FormField>

                  <FormField label="ESTADO">
                    <select style={s.formInput} value={form.estado} onChange={e => setF('estado', e.target.value)}>
                      <option value="disponible">Disponible</option>
                      <option value="reservada">Reservada</option>
                      <option value="vendida">Vendida</option>
                    </select>
                  </FormField>

                  <div style={{ gridColumn: '1 / -1' }}>
                    <FormField label="DESCRIPCIÓN / NOTAS">
                      <textarea
                        style={{ ...s.formInput, minHeight: 80, resize: 'vertical' }}
                        value={form.descripcion}
                        onChange={e => setF('descripcion', e.target.value)}
                        placeholder="Extras, estado de la moto, revisión reciente..."
                      />
                    </FormField>
                  </div>
                </div>

                {/* PREVIEW MARGEN */}
                {form.precio_compra && form.precio_venta && (
                  <div style={s.margenBox}>
                    <span style={{ color: 'var(--text3)', fontSize: 12 }}>Margen estimado:</span>
                    <span style={{ color: 'var(--green)', fontWeight: 700, fontFamily: 'Space Mono', fontSize: 14 }}>
                      +{(parseFloat(form.precio_venta) - parseFloat(form.precio_compra)).toLocaleString('es-ES')}€
                    </span>
                  </div>
                )}
              </div>

              <div style={s.modalFooter}>
                <button type="button" onClick={cerrarModal} style={s.btnGhost}>Cancelar</button>
                <button type="submit" style={s.btnPrimary} disabled={guardando}>
                  {guardando ? 'Guardando...' : modoEditar ? '💾 Guardar cambios' : '➕ Añadir moto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TOAST */}
      {toast && (
        <div style={s.toast}>{toast}</div>
      )}
    </div>
  )
}

// ─── SUB-COMPONENTES ──────────────────────────────────────────────────────────
function KpiCard({ label, value, color, sub }) {
  return (
    <div style={s.kpiCard}>
      <div style={{ fontSize: 10, color: 'var(--text3)', letterSpacing: '0.3em', textTransform: 'uppercase', marginBottom: 8, fontFamily: 'Space Mono' }}>{label}</div>
      <div className="bebas" style={{ fontSize: 36, color, lineHeight: 1 }}>{value}</div>
      <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 4 }}>{sub}</div>
      <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 2, background: color, opacity: 0.6 }} />
    </div>
  )
}

function FormField({ label, children }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      <label style={{ fontSize: 9, color: 'var(--text3)', letterSpacing: '0.3em', fontFamily: 'Space Mono' }}>{label}</label>
      {children}
    </div>
  )
}

function LeadsSection({ leads, loading, onEstado, onEliminar }) {
  if (loading) return (
    <div style={{textAlign:'center',padding:'80px 20px',color:'var(--text3)'}}>
      <div style={{fontSize:40,marginBottom:12}}>⏳</div>
      <div style={{fontFamily:'Space Mono',fontSize:13}}>Cargando leads...</div>
    </div>
  )
  if (leads.length === 0) return (
    <div style={{textAlign:'center',padding:'80px 20px',color:'var(--text3)',background:'var(--bg3)',border:'1px solid var(--border2)'}}>
      <div style={{fontSize:48,marginBottom:16,opacity:0.4}}>👥</div>
      <div>No hay leads todavía. Aparecerán aquí cuando alguien rellene el formulario de la web.</div>
    </div>
  )
  return (
    <div style={{background:'var(--bg3)',border:'1px solid var(--border2)',overflowX:'auto'}}>
      <table style={{width:'100%',borderCollapse:'collapse',fontSize:14}}>
        <thead>
          <tr>
            {['Nombre','Teléfono','Interés','Mensaje','Estado','Fecha','Acciones'].map(h => (
              <th key={h} style={{textAlign:'left',padding:'10px 14px',fontSize:9,fontWeight:700,letterSpacing:'0.3em',textTransform:'uppercase',color:'var(--text3)',borderBottom:'1px solid var(--border2)',whiteSpace:'nowrap',fontFamily:'Space Mono'}}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {leads.map(lead => (
            <tr key={lead.id} style={{borderBottom:'1px solid rgba(255,255,255,0.03)'}}>
              <td style={{padding:'13px 14px',fontWeight:700,color:'var(--text)'}}>{lead.nombre}</td>
              <td style={{padding:'13px 14px',fontFamily:'Space Mono',fontSize:12,color:'var(--orange)'}}>{lead.telefono}</td>
              <td style={{padding:'13px 14px',color:'var(--text2)'}}>{lead.interes || '—'}</td>
              <td style={{padding:'13px 14px',color:'var(--text3)',fontSize:12,maxWidth:200}}>
                <div style={{overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{lead.mensaje || '—'}</div>
              </td>
              <td style={{padding:'13px 14px'}}>
                <select
                  value={lead.estado || 'nuevo'}
                  onChange={e => onEstado(lead.id, e.target.value)}
                  style={{background:LEAD_BG[lead.estado||'nuevo'],border:'none',color:LEAD_COLOR[lead.estado||'nuevo'],padding:'4px 8px',fontFamily:'Space Mono',fontSize:10,fontWeight:700,cursor:'pointer',outline:'none'}}
                >
                  {Object.entries(LEAD_ESTADOS).map(([k,v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </td>
              <td style={{padding:'13px 14px',fontFamily:'Space Mono',fontSize:11,color:'var(--text3)',whiteSpace:'nowrap'}}>
                {lead.created_at ? new Date(lead.created_at).toLocaleDateString('es-ES') : '—'}
              </td>
              <td style={{padding:'13px 14px'}}>
                <button onClick={() => onEliminar(lead.id)} style={{background:'rgba(239,68,68,0.08)',border:'1px solid rgba(239,68,68,0.2)',color:'var(--red)',padding:'6px 10px',cursor:'pointer',fontSize:13,borderRadius:2}}>🗑️</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ─── ESTILOS ──────────────────────────────────────────────────────────────────
const s = {
  layout: { display: 'flex', minHeight: '100vh', position: 'relative' },
  gridBg: {
    position: 'fixed', inset: 0, zIndex: 0,
    backgroundImage: 'linear-gradient(rgba(245,158,11,0.03) 1px,transparent 1px),linear-gradient(90deg,rgba(245,158,11,0.03) 1px,transparent 1px)',
    backgroundSize: '40px 40px', pointerEvents: 'none',
  },

  // SIDEBAR
  sidebar: {
    width: 220, minHeight: '100vh', position: 'fixed', left: 0, top: 0, bottom: 0,
    background: 'var(--bg2)', borderRight: '1px solid var(--border2)',
    display: 'flex', flexDirection: 'column', zIndex: 50,
  },
  sidebarTop: { padding: '28px 20px 20px', borderBottom: '1px solid var(--border2)', textAlign: 'center' },
  hex: {
    width: 44, height: 44, background: 'var(--orange)',
    clipPath: 'polygon(20% 0%,80% 0%,100% 50%,80% 100%,20% 100%,0% 50%)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: 20, margin: '0 auto 10px',
  },
  brandName: { fontSize: 24, color: 'var(--orange)', lineHeight: 1 },
  brandSub: { fontSize: 9, color: 'var(--text3)', letterSpacing: '0.4em', marginTop: 3 },
  nav: { flex: 1, padding: '16px 0' },
  navLabel: { fontSize: 9, color: 'var(--text3)', letterSpacing: '0.4em', padding: '8px 20px 4px', textTransform: 'uppercase' },
  navItem: {
    padding: '11px 20px', fontSize: 13, fontWeight: 600, color: 'var(--text2)',
    cursor: 'pointer', letterSpacing: '0.05em', textTransform: 'uppercase',
  },
  navActive: {
    color: 'var(--orange)', background: 'rgba(245,158,11,0.08)',
    borderLeft: '2px solid var(--orange)',
  },
  sidebarBottom: { padding: '16px 20px', borderTop: '1px solid var(--border2)' },
  userInfo: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 },
  avatar: {
    width: 32, height: 32, background: 'var(--orange)', borderRadius: 2,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: 14, fontWeight: 700, color: '#000', fontFamily: 'Space Mono',
  },
  logoutBtn: {
    width: '100%', background: 'none', border: '1px solid var(--border2)',
    color: 'var(--text3)', padding: '8px', cursor: 'pointer',
    fontFamily: 'Rajdhani, sans-serif', fontSize: 12, fontWeight: 600,
    letterSpacing: '0.1em', textTransform: 'uppercase', transition: 'all 0.2s',
  },

  // MAIN
  main: { marginLeft: 220, flex: 1, minHeight: '100vh', position: 'relative', zIndex: 1 },
  topbar: {
    height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '0 28px', borderBottom: '1px solid var(--border2)',
    background: 'rgba(8,8,8,0.9)', backdropFilter: 'blur(20px)',
    position: 'sticky', top: 0, zIndex: 40,
  },
  pageTitle: { fontSize: 26, lineHeight: 1 },
  pageDate: { fontSize: 10, color: 'var(--text3)', marginTop: 2, letterSpacing: '0.1em' },
  dot: {
    display: 'inline-block', width: 6, height: 6, borderRadius: '50%',
    background: 'var(--green)', marginRight: 5,
  },
  content: { padding: '24px 28px' },

  // KPIs
  kpiGrid: { display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14, marginBottom: 20 },
  kpiCard: {
    background: 'var(--bg3)', border: '1px solid var(--border2)',
    padding: '18px 20px', position: 'relative', overflow: 'hidden',
  },

  // FILTROS
  filtros: { display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center' },
  searchWrap: { position: 'relative', flex: 1, minWidth: 200 },
  searchIcon: { position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', fontSize: 13, color: 'var(--text3)' },
  searchInput: {
    width: '100%', background: 'var(--bg3)', border: '1px solid var(--border2)',
    color: 'var(--text)', padding: '9px 12px 9px 32px',
    fontFamily: 'Rajdhani, sans-serif', fontSize: 14, outline: 'none',
  },
  select: {
    background: 'var(--bg3)', border: '1px solid var(--border2)', color: 'var(--text2)',
    padding: '9px 12px', fontFamily: 'Rajdhani, sans-serif', fontSize: 14, outline: 'none', cursor: 'pointer',
  },

  // TABLA
  tableCard: { background: 'var(--bg3)', border: '1px solid var(--border2)' },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: 14 },
  th: {
    textAlign: 'left', padding: '10px 14px', fontSize: 9, fontWeight: 700,
    letterSpacing: '0.3em', textTransform: 'uppercase', color: 'var(--text3)',
    borderBottom: '1px solid var(--border2)', whiteSpace: 'nowrap',
  },
  tr: { borderBottom: '1px solid rgba(255,255,255,0.03)', transition: 'background 0.15s' },
  td: { padding: '13px 14px', color: 'var(--text2)', verticalAlign: 'middle' },
  mono: { fontFamily: 'Space Mono, monospace', fontSize: 12 },
  badge: {
    display: 'inline-block', padding: '3px 9px', fontSize: 10, fontWeight: 700,
    letterSpacing: '0.1em', textTransform: 'uppercase', fontFamily: 'Space Mono',
  },
  fotoThumb: {
    width: 52, height: 40, background: 'var(--bg4)', borderRadius: 2,
    display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
  },
  fotoImg: { width: '100%', height: '100%', objectFit: 'cover' },

  // BOTONES
  btnPrimary: {
    background: 'var(--orange)', border: 'none', color: '#000', padding: '10px 20px',
    fontFamily: 'Rajdhani, sans-serif', fontSize: 14, fontWeight: 700,
    letterSpacing: '0.05em', cursor: 'pointer', textTransform: 'uppercase',
  },
  btnGhost: {
    background: 'none', border: '1px solid var(--border2)', color: 'var(--text2)',
    padding: '10px 20px', fontFamily: 'Rajdhani, sans-serif', fontSize: 14,
    fontWeight: 600, cursor: 'pointer', textTransform: 'uppercase', letterSpacing: '0.05em',
  },
  btnEdit: {
    background: 'var(--bg4)', border: '1px solid var(--border2)', color: 'var(--text2)',
    padding: '6px 10px', cursor: 'pointer', fontSize: 13, borderRadius: 2,
  },
  btnDelete: {
    background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)',
    color: 'var(--red)', padding: '6px 10px', cursor: 'pointer', fontSize: 13, borderRadius: 2,
  },
  btnDanger: {
    background: 'var(--red)', border: 'none', color: '#fff',
    padding: '6px 10px', cursor: 'pointer', fontSize: 11, fontWeight: 700,
    fontFamily: 'Rajdhani, sans-serif', letterSpacing: '0.05em', borderRadius: 2,
  },

  // EMPTY
  empty: {
    textAlign: 'center', padding: '80px 20px', color: 'var(--text3)',
    background: 'var(--bg3)', border: '1px solid var(--border2)',
  },

  // MODAL
  overlay: {
    position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)',
    backdropFilter: 'blur(4px)', zIndex: 200, display: 'flex',
    alignItems: 'center', justifyContent: 'center', padding: 20,
  },
  modal: {
    background: 'var(--bg3)', border: '1px solid var(--border)',
    width: '100%', maxWidth: 600, maxHeight: '90vh', overflowY: 'auto',
  },
  modalHeader: {
    padding: '20px 24px', borderBottom: '1px solid var(--border2)',
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    position: 'sticky', top: 0, background: 'var(--bg3)', zIndex: 1,
  },
  modalTitle: { fontSize: 30, color: 'var(--orange)' },
  closeBtn: {
    background: 'none', border: '1px solid var(--border2)', color: 'var(--text3)',
    width: 32, height: 32, cursor: 'pointer', fontSize: 14,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  modalBody: { padding: '20px 24px' },
  modalFooter: {
    padding: '16px 24px', borderTop: '1px solid var(--border2)',
    display: 'flex', gap: 10, justifyContent: 'flex-end',
    position: 'sticky', bottom: 0, background: 'var(--bg3)',
  },
  fotoZone: {
    width: '100%', height: 140, background: 'var(--bg4)',
    border: '1px dashed var(--border2)', cursor: 'pointer',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    marginBottom: 16, overflow: 'hidden',
    transition: 'border-color 0.2s',
  },
  formGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 },
  formInput: {
    background: 'var(--bg4)', border: '1px solid var(--border2)',
    color: 'var(--text)', padding: '10px 12px',
    fontFamily: 'Rajdhani, sans-serif', fontSize: 14, outline: 'none', width: '100%',
  },
  margenBox: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    background: 'rgba(34,197,94,0.06)', border: '1px solid rgba(34,197,94,0.15)',
    padding: '10px 14px', marginTop: 16,
  },

  // TOAST
  toast: {
    position: 'fixed', bottom: 24, right: 24, zIndex: 300,
    background: 'var(--bg3)', border: '1px solid var(--border)',
    padding: '12px 20px', fontSize: 14, fontWeight: 600,
    boxShadow: '0 4px 24px rgba(0,0,0,0.4)',
  },
}
