import {useEffect, useState} from 'react'
import './App.css'
import {jikanEdge, type UserAnimeListEntry} from "./jikan-edge.ts";
import {useInfiniteQuery} from "@tanstack/react-query";


// Initialize the client
// const jikan = new JikanClient({baseUrl: 'https://jikan.lucashdo.com/v1'});

const getList = async () => {
    try {
        // TODO paginate!
        const r = await jikanEdge.getUserAnimeList("tvb999", { limit: 300 });
        // console.log(import.meta.env.VITE_MAL_ID)
        // const r = await fetch(import.meta.env.VITE_MAL_URL + '/v2/users/tvb999/animelist?limit=1000&fields=id,title,main_picture,alternative_titles,start_date,end_date,mean,rank,popularity,num_list_users,num_scoring_users,nsfw,created_at,updated_at,media_type,status,my_list_status,list_status,num_episodes,start_season,broadcast,source,rating,pictures,background,related_manga,statistics', { //https://cors-anywhere.com/api.myanimelist.net:443/v2/users/tvb999/animelist?limit=1000&fields=id,title,main_picture,alternative_titles,start_date,end_date,mean,rank,popularity,num_list_users,num_scoring_users,nsfw,created_at,updated_at,media_type,status,my_list_status,list_status,num_episodes,start_season,broadcast,source,rating,pictures,background,related_manga,statistics', {
        //     headers: {
        //         'X-MAL-CLIENT-ID': import.meta.env.VITE_MAL_ID
        //     }
        // });
        // if (r.ok) {
        //     const list : AnimeListNode[] = (await r.json()).data;
        //     return list.filter(x => x.list_status.status !== "plan_to_watch")
        // }
        // throw new Error("Fetch error: " + r.status);
        console.log(r);
        // console.log(r.meta)
        // TODO handle meta & etag for the userlist - per page. map full url to etag
        //      maybe that needs to be in the request function in jikan-edge.ts?
        return r.data.filter(x => x.status !== "plan_to_watch");
    } catch (error) {
        console.error("Error fetching user list:", error);
    }
}

// Fetch anime information
// const getAnime = async () => {
//     try {
//         const response = await jikan.anime.getById(5114); // Fullmetal Alchemist: Brotherhood
//         console.log(response.data);
//     } catch (error) {
//         console.error('Error fetching anime:', error);
//     }
// };

// interface AnimeListNode {
//     list_status: {
//         score: number,
//         is_rewatching: boolean,
//         num_episodes_watched: number,
//         status: string,
//         updated_at: string
//     },
//     node: {
//         id: number,
//         alternative_titles: Record<string, string>,
//         main_picture: {
//             medium: string,
//             large: string
//         },
//         title: string
//     }
// }

function App() {

    /**
     * Rate limit: 30/10s, 60/60s. Initial burst of user list + anime details = n / 300 + n / 50.
     * Should be fine to burst it until a list of 1200 encountered - then page load will take 10+s
     * If that becomes a problem, consider grouping the MAL ids in the anime detail query in a way that maximized likelihood as many batches of 50 have no changes (and hit those last)
     *      (that way an insert into slot 0 doesn't invalidate every single batch.) Maybe just numerical order by ID grouped into "we have before" and "new". Burns one now at the cost of all of them next load?
     *      Maybe use insertion order then? Stored in local storage.
     */

    const userListQuery = useInfiniteQuery({
        queryKey: ['userAnimeList'],
        queryFn: async ({pageParam = 1}) => {
            return await jikanEdge.getUserAnimeList("tvb999", { limit: 300, page: pageParam })
        },
        initialPageParam: 1,
        getNextPageParam: (lastPage/*, allPages*/) => {
            return lastPage?.meta.pagination?.hasNextPage ? lastPage?.meta.pagination?.page + 1 : undefined;
        },
    });
    useEffect(() => {
        if (userListQuery.hasNextPage && !userListQuery.isFetchingNextPage) {
            userListQuery.fetchNextPage();
        }
    }, [userListQuery]);

    const list = userListQuery.data?.pages.flatMap(page => page.data).filter(x => x.status !== "plan to watch");

    const animeDetailsQuery = useInfiniteQuery({
        queryKey: ['animeDetails'],
        queryFn: async ({pageParam = 1}) => {
            return await jikanEdge.getAnime({ids: list?.slice(pageParam - 1, pageParam + 49).map(x => x.malId)})
        },
        initialPageParam: 1,
        getNextPageParam: (lastPage, allPages, lastPageParam) => {
            return lastPageParam + 50 < (list?.length ?? 0) ? lastPageParam + 50 : undefined;
        },
        enabled: !!userListQuery.data && !userListQuery.hasNextPage,
    });
    useEffect(() => {
        if (animeDetailsQuery.isEnabled && animeDetailsQuery.hasNextPage && !animeDetailsQuery.isFetchingNextPage) {
            animeDetailsQuery.fetchNextPage();
        }
    }, [animeDetailsQuery]);


    const details = new Map(animeDetailsQuery.data?.pages.flatMap(page => page.data).map(x => [x.malId, x]));
    console.log("infinite:", list, details);

    /**
     * TODO:
     * Start with list of anime from the list as left column and table out the characters/VAs for each.
     * If click on an anime title, show the characters & VA for that anime as left column, and each row has the
     * other roles that VA has done. "dense" view. "Sparse" view makes every column the same other show, sorted by # overlaps. (lots of side scrolling)
     *
     * On all pages have an EN/JP toggle.
     */

    /**
     * TODO: updatedAt in userlist should indicate priority during background-thread updates of character data
     */

    return (
    <>
        <h1>Anime List</h1>
        {list?.map(anime => <div key={anime.malId}>
            <figure style={{maxWidth: '150px'}}>
                <img src={anime.imageUrl ?? ""} style={{maxWidth: '80px', maxHeight: '130px'}}/>
                <figcaption style={{fontSize: '.75em'}}>{ details?.get(anime.malId)?.titleEnglish ?? anime.title}</figcaption>
            </figure>
        </div>)}
    </>
    )
}


export default App
