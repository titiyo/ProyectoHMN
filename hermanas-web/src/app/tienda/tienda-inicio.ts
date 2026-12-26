import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CatalogoService, seVendePor } from '../services/catalogo.service';
import { Carrusel } from './carrusel';
import { Producto3d } from './producto-3d';
import { ProductoCard } from './producto-card';
import { environment } from '../../environments/environment';

const ADELANTO = 5; // productos por categoría en la portada

// Portada: qué venden (con fotos), cómo funciona, y una franja deslizable por categoría con "Ver más".
@Component({
  selector: 'app-tienda-inicio',
  imports: [RouterLink, Carrusel, Producto3d, ProductoCard],
  templateUrl: './tienda-inicio.html',
  styleUrl: './tienda-inicio.scss',
})
export class TiendaInicio {
  protected catalogo = inject(CatalogoService);
  protected consulta = `https://wa.me/${environment.whatsapp}?text=${encodeURIComponent('Hola! Quería hacer una consulta.')}`;

  protected seVendePor = seVendePor;

  protected secciones = computed(() =>
    this.catalogo.categorias().map((c) => ({
      categoria: c,
      adelanto: this.catalogo.ordenar(c.variedades).slice(0, ADELANTO),
    })),
  );
}
