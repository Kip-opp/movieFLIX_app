import { useState, useEffect } from 'react';
import axios from 'axios';

function useFetch(url) {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchData = async () => {setLoading (true);
            try {
                const response = await axios.get(url);
                setData(response.data.results);
                setError(null);
            } catch (err) {
                setError(err.message);
                setData([]);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [url]);

    return { data, loading, error };
}

export default useFetch;

//"This custom hook abstracts data fetching logic so it's reusable across components"
// "useEffect with [url] dependency ensures refetch when URL changes"
// "axios simplifies HTTP requests and error handling"
// "Returns data, loading state, and error for easy consumption in components"