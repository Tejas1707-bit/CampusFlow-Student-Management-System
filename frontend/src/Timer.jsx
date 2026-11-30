import {useState , useEffect} from 'react';

function Timer(){
    const[seconds,setSeconds]=useState(0);
    useEffect(() => {
    const timer = setInterval(() => {
        setSeconds((previousSeconds) => previousSeconds + 1);
    }, 1000);

    return () => {
        clearInterval(timer);
    };
}, []);
    return(
        <div>
            {
                seconds
            }
        </div>
    );
}

export default Timer;