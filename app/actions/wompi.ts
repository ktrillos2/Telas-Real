"use server"

import crypto from "crypto"
import { client } from "@/sanity/lib/client"

const MAX_DIFFERENCE_IN_CENTS = 100

export async function generateWompiSignature(reference: string, amountInCents: number) {
    const integritySecret = process.env.WOMPI_INTEGRITY_SECRET
    if (!integritySecret) {
        throw new Error("WOMPI_INTEGRITY_SECRET is not defined")
    }
    const currency = "COP"

    // Solo se firma el total guardado del pedido
    const order = await client.withConfig({ useCdn: false }).fetch(
        `*[_type == "order" && !(_id in path("drafts.**")) && (_id == $reference || orderNumber == $reference)][0]{ total }`,
        { reference: String(reference) }
    )
    const expectedInCents = Math.round(Number(order?.total) * 100)
    if (!(Math.abs(expectedInCents - amountInCents) <= MAX_DIFFERENCE_IN_CENTS)) {
        console.error(`[Wompi] Monto distinto al total del pedido ${reference}: ${amountInCents} vs ${expectedInCents}`)
        throw new Error("El monto no coincide con el total del pedido")
    }

    const chain = `${reference}${amountInCents}${currency}${integritySecret}`
    const signature = crypto.createHash("sha256").update(chain).digest("hex")

    return signature
}
