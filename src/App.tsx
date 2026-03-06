import {useEffect, useState} from 'react'
import reactLogo from './assets/react.svg'
import viteLogo from '/vite.svg'
import './App.css'
import { JikanClient, type Anime } from 'myanimelist-wrapper';

// Initialize the client
const jikan = new JikanClient();

const getList = async () => {
    try {
        console.log(import.meta.env.VITE_MAL_ID)
        const r = await fetch('https://cors-anywhere.com/https://api.myanimelist.net/v2/users/tvb999/animelist?limit=1000&fields=id,title,main_picture,alternative_titles,start_date,end_date,mean,rank,popularity,num_list_users,num_scoring_users,nsfw,created_at,updated_at,media_type,status,my_list_status,list_status,num_episodes,start_season,broadcast,source,rating,pictures,background,related_manga,statistics', {
            headers: {
                'X-MAL-CLIENT-ID': import.meta.env.VITE_MAL_ID
            }
        });
        if (r.ok) {
            return await r.json();
        }
        throw new Error("Fetch error: " + r.status);
    } catch (error) {
        console.error("Error fetching user list:", error);
    }
}

// Fetch anime information
const getAnime = async () => {
    try {
        const response = await jikan.anime.getById(5114); // Fullmetal Alchemist: Brotherhood
        console.log(response.data);
    } catch (error) {
        console.error('Error fetching anime:', error);
    }
};

interface AnimeListNode {
    list_status: {
        score: number,
        is_rewatching: boolean,
        num_episodes_watched: number,
        status: string,
        updated_at: string
    },
    node: {
        id: number,
        alternative_titles: Record<string, string>,
        main_picture: {
            medium: string,
            large: string
        },
        title: string
    }
}

function App() {
    const [list, setList] = useState<AnimeListNode[]>([]);
    useEffect(() => {
        function getChars(list: AnimeListNode[], ind: number) {
            if (ind < list.length) {
                jikan.anime.getCharacters(list[ind].node.id).then(chars => {
                    console.log(chars);
                })
                // TODO backoff for ratelimited real fetches.
                setTimeout(() => getChars(list, ind + 1), 10);
            }
        }

        getList().then(d => {
            setList(d.data);
            console.log(d.data)
            getChars(d.data, 0);
        });
    }, []);

    return (
    <>
        <h1>Anime List</h1>
        {list.map(anime => <div key={anime.node.id}><img src={anime.node.main_picture.medium} style={{maxWidth: '80px', maxHeight: '130px'}}/>{anime.node.alternative_titles['en'] ?? anime.node.title}</div>)}
    </>
    )
}

export default App
