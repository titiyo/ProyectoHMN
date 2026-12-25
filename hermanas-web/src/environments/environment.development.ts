// Desarrollo (ng serve). angular.json reemplaza environment.ts por este archivo.
export const environment = {
  apiUrl: 'http://localhost:3000',
  // WhatsApp que recibe los pedidos del carrito (549 + característica sin 0 + número sin 15).
  // Acá va el de prueba, para no escribirle al local mientras se desarrolla.
  whatsapp: '5492494382000',
};
