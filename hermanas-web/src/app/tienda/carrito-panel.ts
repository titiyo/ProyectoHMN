import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CarritoService, LineaCarrito } from '../services/carrito.service';
import { pesos } from '../services/catalogo.service';
import { diasDeRetiro } from './retiro';

// Panel lateral del carrito: renglones, total, datos de retiro y botón de WhatsApp.
@Component({
  selector: 'app-carrito-panel',
  imports: [FormsModule],
  templateUrl: './carrito-panel.html',
  styleUrl: './carrito-panel.scss',
})
export class CarritoPanel {
  protected carrito = inject(CarritoService);
  protected pesos = pesos;

  // Se recalcula cada vez que se abre el carrito: si la página quedó abierta desde ayer,
  // "Hoy" y los horarios que quedan son los de ahora.
  protected dias = computed(() => {
    this.carrito.abierto();
    return diasDeRetiro(new Date());
  });
  protected nombre = signal('');
  protected dia = signal('');
  protected horario = signal('');
  protected telefono = signal('');
  protected web = ''; // campo trampa: invisible para personas
  protected enviado = signal(false);

  // Depende del día: el sábado abre solo a la mañana, y hoy no se ofrece lo que ya pasó.
  protected horarios = computed(() => this.dias().find((d) => d.valor === this.dia())?.horarios ?? []);

  private datos = computed(() => ({
    nombre: this.nombre(),
    dia: this.dia(),
    horario: this.horario(),
    telefono: this.telefono(),
  }));

  protected mensaje = computed(() => this.carrito.mensaje(this.datos()));
  protected enlace = computed(() => this.carrito.enlaceWhatsapp(this.mensaje()));
  protected listo = computed(
    () => this.carrito.cantidad() > 0 && this.nombre().trim() !== '' && this.horarios().includes(this.horario()),
  );

  cambiarDia(valor: string) {
    this.dia.set(valor);
    if (!this.horarios().includes(this.horario())) this.horario.set('');
  }

  detalle(l: LineaCarrito) {
    const precio = l.precio.precio === null ? 'precio a confirmar' : pesos(l.subtotal);
    return `${l.precio.presentacion} · ${precio}`;
  }

  // Se ejecuta en el mismo clic que abre WhatsApp (el enlace sigue su curso solo).
  // Registrar el pedido en el panel no frena al cliente: si falla, su WhatsApp igual salió.
  enviar() {
    this.carrito.registrar(this.datos(), this.web).subscribe({ error: () => {} });
    this.enviado.set(true);
  }

  // Después de mandar: carrito nuevo para el próximo pedido.
  terminar() {
    this.carrito.vaciar();
    this.enviado.set(false);
    this.carrito.abierto.set(false);
  }
}
