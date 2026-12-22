import { NextResponse } from 'next/server';
import { client } from '@/sanity/lib/client';

export const revalidate = 60; // Cache por 60 segundos (puedes ajustarlo si deseas que sea instántaneo)

export async function GET() {
    try {
        // Obtener solo las reseñas visibles, ordenadas por fecha más reciente
        const query = `*[_type == "review" && isVisible == true] | order(date desc)[0...20]`;
        const reviews = await client.fetch(query);

        return NextResponse.json({ data: reviews });
    } catch (error) {
        console.error("Error fetching reviews from Sanity:", error);
        return NextResponse.json({ error: 'Error al obtener reseñas' }, { status: 500 });
    }
}

