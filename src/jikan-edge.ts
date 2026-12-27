const BASE_URL = "https://jikan.lucashdo.com/v1";

// --- Shared Envelope & Meta Types ---

export interface JikanPagination {
    page: number;
    limit: number;
    count: number;
    total: number | null; // Populated on user list routes; null elsewhere
    hasNextPage: boolean;
}

export interface JikanMeta {
    cached: boolean;
    stale: boolean;
    refreshFailed: boolean;
    fetchedAt: string;
    pagination?: JikanPagination;
    notStored?: number[]; // Returned on batch /v1/anime?ids=... for uncached IDs
}

export interface JikanResponse<T> {
    data: T;
    meta: JikanMeta;
    etag: string
}

export interface JikanErrorResponse {
    error: {
        code: string;
        message: string;
        requestId: string;
    };
}

// --- Domain Models ---

export interface JikanImages {
    small: string | null;
    medium: string | null;
    large: string | null;
}

export interface JikanNamedEntity {
    malId: number;
    name: string;
    url: string;
}

export interface UserAnimeListEntry {
    malId: number;
    title: string;
    url: string;
    imageUrl: string | null;
    images?: JikanImages;
    status: string | null; // e.g., "watching", "completed", "on_hold", "dropped", "plan_to_watch"
    score: number;
    episodesWatched: number;
    totalEpisodes: number | null;
    type: string | null;
    startedAt: string | null;
    finishedAt: string | null;
    updatedAt: string | null;
    tags?: string[];
}

export interface AnimeSummary {
    malId: number;
    url: string;
    title: string;
    titleEnglish: string | null;
    titleJapanese?: string | null;
    titleSynonyms?: string[];
    type: string | null;
    episodes: number | null;
    status: string | null;
    aired: {
        from: string | null;
        to: string | null;
        string: string;
    };
    score: number | null;
    scoredBy: number | null;
    rank: number | null;
    members: number | null;
    imageUrl: string | null;
    images: JikanImages;
    genres: JikanNamedEntity[];
    studios: JikanNamedEntity[];
}

export interface VoiceActor {
    person: {
        malId: number;
        url: string;
        name: string;
        imageUrl: string | null;
    };
    language: string;
}

export interface AnimeCharacterEntry {
    character: {
        malId: number;
        url: string;
        name: string;
        imageUrl: string | null;
    };
    role: "Main" | "Supporting" | string;
    voiceActors: VoiceActor[];
}

// --- Client Implementation ---

export interface UserAnimeListParams {
    page?: number;
    limit?: number; // 1–300, default 100
    status?: "watching" | "completed" | "on_hold" | "dropped" | "plan_to_watch" | "all";
}

export interface AnimeSearchParams {
    q?: string;
    ids?: number[]; // Up to 50 IDs (D1 cache lookup only)
    page?: number;
    limit?: number; // 1–50
    type?: "tv" | "ova" | "movie" | "special" | "ona" | "music" | "cm" | "pv" | "tv_special";
    status?: "airing" | "complete" | "upcoming";
    rating?: "g" | "pg" | "pg13" | "r17" | "r" | "rx";
    score?: number;
    genres?: number[];
    genres_exclude?: number[];
    sfw?: boolean;
    producers?: number;
    order_by?: "start_date" | "score" | "episodes" | "end_date" | "type" | "members" | "popularity" | "rating" | "mal_id";
    sort?: "asc" | "desc";
}

async function request<T>(path: string, params?: Record<string, string | number | boolean | undefined>): Promise<JikanResponse<T>> {
    const url = new URL(`${BASE_URL}${path}`);

    if (params) {
        for (const [key, value] of Object.entries(params)) {
            if (value !== undefined) {
                url.searchParams.set(key, String(value));
            }
        }
    }

    const res = await fetch(url.toString());
    const json = await res.json();
    json.etag = res.headers.get("ETag");

    if (!res.ok) {
        const err = json as JikanErrorResponse;
        throw new Error(`[${err.error?.code ?? res.status}] ${err.error?.message ?? res.statusText}`);
    }

    return json as JikanResponse<T>;
}

export const jikanEdge = {
    /**
     * GET /v1/users/:username/animelist
     */
    getUserAnimeList(username: string, params: UserAnimeListParams = {}) {
        return request<UserAnimeListEntry[]>(`/users/${encodeURIComponent(username)}/animelist`, {
            page: params.page,
            limit: params.limit,
            status: params.status,
        });
    },

    /**
     * GET /v1/anime (supports search filters or batch `ids` up to 50)
     */
    getAnime(params: AnimeSearchParams = {}) {
        return request<AnimeSummary[]>("/anime", {
            ...params,
            ids: params.ids?.join(","),
            genres: params.genres?.join(","),
            genres_exclude: params.genres_exclude?.join(","),
        });
    },

    /**
     * GET /v1/anime/:id (useful fallback for IDs returned in `meta.notStored`)
     */
    getAnimeById(id: number) {
        return request<AnimeSummary>(`/anime/${id}`);
    },

    /**
     * GET /v1/anime/:id/characters
     */
    getAnimeCharacters(id: number) {
        return request<AnimeCharacterEntry[]>(`/anime/${id}/characters`);
    },
};