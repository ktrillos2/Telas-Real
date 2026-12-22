import { NextRequest, NextResponse } from 'next/server';
import {
  getWhatsAppStatus,
  getWhatsAppQr,
  testWhatsAppTemplate,
  sendWhatsAppPing,
  disconnectWhatsApp
} from '@/lib/whatsapp/service';
import { internationalPhone } from '@/lib/whatsapp/kt';
import { isAdminPasswordConfigured, isAdminRequest } from '@/lib/whatsapp/admin-auth';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const maxDuration = 60;

// Número por defecto del botón "Enviar mensaje de prueba". Vive solo en el servidor: el navegador nunca lo recibe.
// Quien entró con la contraseña puede escribir otro celular; el texto siempre es el de prueba.
const PING_PHONE = (process.env.WHATSAPP_PING_PHONE || '573116360057').replace(/\D/g, '');
const PING_MESSAGE = '✨ *Telas Real* | Mensaje de prueba exitoso.\n\nEl bot de WhatsApp está conectado y listo para enviar notificaciones automáticas de pedidos.';

/** Oculta números de teléfono en textos que van al navegador (errores del bot, historial). */
function maskPhones(text: unknown): string {
  return String(text ?? '').replace(/\+?\d[\d\s-]{6,}\d/g, '•••');
}

function maskPhone(phone: unknown): string {
  const digits = String(phone ?? '').replace(/\D/g, '');
  return digits ? `•••${digits.slice(-2)}` : '';
}

/** Todo el panel exige la contraseña de /admin/whatsapp (cookie de sesión). */
function unauthorized() {
  return NextResponse.json(
    {
      error: 'UNAUTHORIZED',
      message: isAdminPasswordConfigured() ? 'Ingresa la contraseña del panel.' : 'Falta configurar WHATSAPP_ADMIN_PASSWORD en Vercel.',
    },
    { status: 401, headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function GET(req: NextRequest) {
  if (!isAdminRequest(req)) return unauthorized();
  const rawStatus: any = await getWhatsAppStatus();
  // Sin números de teléfono en la respuesta: ni el de prueba ni los de los clientes del historial
  const { testPhone: _testPhone, recentHistory, ...status } = rawStatus || {};
  if (Array.isArray(recentHistory)) {
    status.recentHistory = recentHistory.map((h: any) => ({ ...h, phone: maskPhone(h?.phone), snippet: maskPhones(h?.snippet) }));
  }
  let qrData = null;

  if (status.status === 'QR_READY' || status.hasQr) {
    qrData = await getWhatsAppQr();
  }

  return NextResponse.json(
    {
      ...status,
      qrData
    },
    {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0',
        'Pragma': 'no-cache',
        'Expires': '0',
      }
    }
  );
}

export async function POST(req: NextRequest) {
  if (!isAdminRequest(req)) return unauthorized();

  try {
    const body = await req.json();
    const { action, template, data, phone } = body;

    if (action === 'logout' || action === 'disconnect') {
      const result = await disconnectWhatsApp();
      return NextResponse.json(result);
    }

    if (action === 'test') {
      const result = await testWhatsAppTemplate(template, data);
      return NextResponse.json(result);
    }

    // Mensaje de prueba: solo se informa si salió o no
    if (action === 'ping') {
      const testPhone = phone ? internationalPhone(phone) : PING_PHONE;
      if (!testPhone) return NextResponse.json({ success: false, error: 'Escribe un celular válido, por ejemplo 300 123 4567.' }, { status: 400 });
      const result: any = await sendWhatsAppPing(testPhone.replace(/\D/g, ''), PING_MESSAGE);
      return NextResponse.json(
        result?.success
          ? { success: true }
          : { success: false, error: maskPhones(result?.message || result?.error || 'No se pudo enviar el mensaje.') }
      );
    }

    // La acción "send" (cualquier número y texto) se quitó: esta ruta es pública y permitía
    // enviar mensajes desde el WhatsApp de la tienda a cualquier persona.
    return NextResponse.json(
      { success: false, error: 'Acción no válida. Usa "disconnect", "test" o "ping".' },
      { status: 400 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Error interno al procesar solicitud' },
      { status: 500 }
    );
  }
}
