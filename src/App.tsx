import {useEffect, useState} from 'react'
import reactLogo from './assets/react.svg'
import viteLogo from '/vite.svg'
import './App.css'
import {jikanEdge, type UserAnimeListEntry} from "./jikan-edge.ts";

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
        return r.data;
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
    const [list, setList] = useState<UserAnimeListEntry[] | undefined>([]);
    useEffect(() => {
        function getChars(list: UserAnimeListEntry[], ind: number) {
            if (ind < (list?.length ?? -1)) {
                jikanEdge.getAnimeCharacters(list[ind].malId).then(chars => {
                    console.log(chars);
                })
                // TODO backoff for ratelimited real fetches.
                // setTimeout(() => getChars(list, ind + 1), 1000);
            }
        }

        getList().then(d => {
            setList(d);
            console.log(d);
            if (d) {
                getChars(d, 0);
            }
        });
    }, []);

    return (
    <>
        <h1>Anime List</h1>
        {list?.map(anime => <div key={anime.malId}><img src={anime.imageUrl ?? ""} style={{maxWidth: '80px', maxHeight: '130px'}}/>{/*anime.node.alternative_titles['en'] ?? */anime.title}</div>)}
    </>
    )
}

export default App
