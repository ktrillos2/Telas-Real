import {
    Body,
    Container,
    Column,
    Head,
    Heading,
    Hr,
    Html,
    Link,
    Preview,
    Row,
    Section,
    Text,
    Tailwind,
    Button,
} from "@react-email/components";
import * as React from "react";

interface AdminOrderNotificationProps {
    orderId: string | number;
    orderDate: string;
    customerName: string;
    customerEmail: string;
    customerPhone?: string;
    customerDocument?: string;
    items: Array<{
        name: string;
        quantity: number;
        price: string;
        designName?: string;
        isCustom?: boolean;
        customDesignUrl?: string;
    }>;
    total: string;
    shippingAddress: string;
    shippingCity?: string;
    shippingDepartment?: string;
    status: string;
    /** Estado en español (ej. "Pagado - En preparación") */
    statusLabel?: string;
    /** true = el pedido ya existía y solo cambió de estado (no es una compra nueva) */
    isStatusUpdate?: boolean;
    /** true = el cliente cambió los productos antes de pagar: reemplaza el correo anterior del mismo pedido */
    isContentUpdate?: boolean;
    paymentMethod: string;
    deliveryMethod?: string;
    carrier?: string;
}

export const AdminOrderNotification = ({
    orderId,
    orderDate,
    customerName,
    customerEmail,
    customerPhone,
    customerDocument,
    items,
    total,
    shippingAddress,
    shippingCity,
    shippingDepartment,
    status,
    statusLabel,
    isStatusUpdate = false,
    isContentUpdate = false,
    paymentMethod,
    deliveryMethod,
    carrier,
}: AdminOrderNotificationProps) => {

    const isPickup = deliveryMethod === 'pickup' || (carrier && /recoger|pickup/i.test(carrier));
    const statusColor = status === 'pending' ? 'text-amber-600' :
        status === 'processing' ? 'text-blue-600' :
            status === 'completed' ? 'text-green-600' : 'text-gray-600';

    return (
        <Html>
            <Tailwind>
                <Head />
                <Preview>{isStatusUpdate
                    ? `Actualización de estado del pedido #${orderId}: ${statusLabel || status} - ${customerName}. No es una compra nueva.`
                    : `${isContentUpdate ? 'Pedido actualizado' : 'Nuevo pedido'} #${orderId} - ${customerName} ${isPickup ? '[RETIRO EN TIENDA]' : ''}`}</Preview>
                <Body className="bg-gray-100 font-sans my-auto mx-auto px-2 py-8">
                    <Container className="max-w-[600px] mx-auto bg-white rounded-lg shadow-sm border border-gray-200">

                        {/* Header */}
                        <Section className="p-6 border-b border-gray-100 bg-gray-50">
                            <Heading className="text-xl font-bold text-gray-800 m-0">
                                {isStatusUpdate
                                    ? `🔄 Actualización de estado del pedido #${orderId}`
                                    : isContentUpdate ? `🔄 Pedido #${orderId} actualizado por el cliente`
                                    : isPickup ? "🏬 Nuevo Pedido para Retiro en Tienda" : "🔔 Nuevo Pedido Recibido"}
                            </Heading>
                            {isStatusUpdate && (
                                <Text className="text-sm text-blue-700 bg-blue-50 rounded px-3 py-2 mt-3 mb-0">
                                    Este pedido ya existía: solo cambió su estado a <strong>{statusLabel || status}</strong>. No es una compra nueva.
                                </Text>
                            )}
                            {isContentUpdate && (
                                <Text className="text-sm text-blue-700 bg-blue-50 rounded px-3 py-2 mt-3 mb-0">
                                    El cliente cambió los productos o el total antes de pagar. Este correo <strong>reemplaza al anterior</strong> del mismo pedido.
                                </Text>
                            )}
                            <Text className="text-gray-500 text-sm mt-1 mb-0">
                                Orden #{orderId.toString()} • {new Date(orderDate).toLocaleDateString('es-CO', { timeZone: 'America/Bogota' })}
                            </Text>
                        </Section>

                        {/* Quick Stats */}
                        <Section className="p-6">
                            <Row>
                                <Column className="w-1/2">
                                    <Text className="text-xs uppercase font-bold text-gray-400 mb-1">Estado</Text>
                                    <Text className={`text-lg font-bold m-0 ${statusColor}`}>{statusLabel || status}</Text>
                                </Column>
                                <Column className="w-1/2 text-right">
                                    <Text className="text-xs uppercase font-bold text-gray-400 mb-1">Total</Text>
                                    <Text className="text-lg font-bold text-gray-800 m-0">{total}</Text>
                                </Column>
                            </Row>
                        </Section>

                        <Hr className="border-gray-100 mx-6" />

                        {/* Customer Info */}
                        <Section className="p-6">
                            <Heading className="text-sm font-bold text-gray-800 uppercase tracking-wider mb-4">
                                Información del Cliente y Despacho
                            </Heading>
                            <div className="bg-gray-50 p-4 rounded-md text-sm text-gray-700">
                                <p className="m-0 mb-2"><strong>Nombre:</strong> {customerName}</p>
                                <p className="m-0 mb-2"><strong>No. Documento (C.C. / NIT):</strong> <span className="font-semibold text-gray-900">{customerDocument || 'No registrado'}</span></p>
                                <p className="m-0 mb-2"><strong>Ciudad / Destino:</strong> <span className="font-semibold text-gray-900">{shippingCity ? (shippingDepartment ? `${shippingCity}, ${shippingDepartment}` : shippingCity) : (isPickup ? 'Bogotá D.C. (Retiro en Tienda)' : 'No especificada')}</span></p>
                                <p className="m-0 mb-2"><strong>Email:</strong> <Link href={`mailto:${customerEmail}`}>{customerEmail}</Link></p>
                                {customerPhone && <p className="m-0 mb-2"><strong>Teléfono:</strong> {customerPhone}</p>}
                                <p className="m-0 mb-2"><strong>Método de Pago:</strong> <span className="uppercase">{paymentMethod === 'cod' ? (isPickup ? 'Pago en Tienda' : 'Contraentrega') : paymentMethod}</span></p>
                                <p className="m-0 mb-2"><strong>Modalidad de Entrega:</strong> <strong className={isPickup ? "text-emerald-700 font-bold" : ""}>{isPickup ? "🏬 RETIRO EN TIENDA (Bogotá Calle 12 # 38-65)" : "🚚 Envío a Domicilio"}</strong></p>
                                <p className="m-0"><strong>Dirección / Punto:</strong> {shippingAddress}</p>
                            </div>
                        </Section>

                        <Hr className="border-gray-100 mx-6" />

                        {/* Items */}
                        <Section className="p-6">
                            <Heading className="text-sm font-bold text-gray-800 uppercase tracking-wider mb-4">
                                Items ({items.length})
                            </Heading>
                            <table className="w-full text-sm text-left">
                                <thead className="bg-gray-50 text-gray-500">
                                    <tr>
                                        <th className="p-2 pb-2 font-medium">Producto</th>
                                        <th className="p-2 pb-2 font-medium text-right">Cant</th>
                                        <th className="p-2 pb-2 font-medium text-right">Total</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {items.map((item, i) => (
                                        <tr key={i} className="border-b border-gray-100 last:border-0">
                                            <td className="p-2 text-gray-800">
                                                <div>{item.name}</div>
                                                {item.designName && (
                                                    <div className="text-xs text-gray-500 mt-0.5">Diseño: {item.designName}</div>
                                                )}
                                                {item.isCustom && item.customDesignUrl && (
                                                    <div className="text-xs mt-1">
                                                        <Link href={item.customDesignUrl} target="_blank" className="text-blue-600 font-semibold underline">
                                                            📥 Descargar Archivo PDF
                                                        </Link>
                                                    </div>
                                                )}
                                            </td>
                                            <td className="p-2 text-gray-600 text-right">{item.quantity}</td>
                                            <td className="p-2 text-gray-800 font-medium text-right">{item.price}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </Section>

                        {/* Actions */}
                        <Section className="p-6 bg-gray-50 border-t border-gray-100 text-center">
                            <Button
                                href="https://sanity.io/manage" // Placeholder or actual admin link
                                className="bg-gray-900 text-white px-5 py-3 rounded text-sm font-medium hover:bg-black"
                            >
                                Ir al Panel de Administración
                            </Button>
                        </Section>

                    </Container>
                </Body>
            </Tailwind>
        </Html>
    );
};

export default AdminOrderNotification;
