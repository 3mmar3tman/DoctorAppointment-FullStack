import React from 'react'
import { useState,useEffect } from 'react';
import { apiUrl } from '../config/api';
function Departments() {
    const [departments, setDepartments] = useState([]);
    const [activeTab,setActiveTab] = useState(null);

    useEffect(()=>{
        fetch(apiUrl("/department/allDepartment"))
        .then(res=>res.json())
        .then(data=>{
            setDepartments(data);
            if(data.length > 0){
                setActiveTab(data[0]._id);
            }
        })
        .catch(err=>console.error("Error fetching departments:", err));
    },[]);

     const handleTabClick=(id)=>{
        setActiveTab(id)
    };



  return (
    <section className=" py-12 bg-white max-w-6xl mx-auto px-4">
        <div className='mb-8 text-center'>
            <h2 className="text-3xl font-bold mb-2">Departments</h2>
            <p className="text-gray-600 max-w-xl mx-auto">
            Explore our specialized medical departments staffed with expert doctors.
            </p>
        </div>

        <div className="flex flex-col md:flex-row gap-6">
              {/* Tabs List */}

          <ul className='flex md:flex-col space-x-4 md:space-x-0 border-b md:border-b-0 md:border-r  border-gray-300'>

            {departments.map((dep)=>(
                <li key={dep._id}>
                    <button 
                    onClick={()=> handleTabClick(dep._id)}
                    className={`w-40 mr-4 block mt-3 px-4 py-2 rounded-t md:rounded-tr-none  md:rounded-1 ${activeTab===dep._id ? "bg-white text-white":"bg-gray-100 text-gray-700 hover:bg-gray-200"}`}
                    >

                    {dep?.name}
                    </button>    
                </li>
            ))}
            
            </ul>   
              {/* Tab Content */} 

              <div className='flex-1 bg-gray-50 p-6 rounded shadow'>
                {departments?.map((dep)=>(
                    dep?._id === activeTab ? (
                        <div key={dep._id} className="flex flex-col md:flex-row items-center gap-6">

                            <div className=''>
                                <h3 className='font-bold text-[#008e9b] mb-2 text-2xl '>{dep?.name}</h3>
                                <p>{dep?.description}</p>
                            </div>

                        <div>

               </div>

        </div>
                    ): null
                )
            )}
              </div>
        </div>



    </section >
    // <section className='py-16 bg-white'>
    //     <div className='max-w-6xl mx-auto px-4 '>
    //         <div className='mb-8 text-center'>
    //             <h2 className="text-3xl font-bold mb-2">Departments</h2>
    //             <p className="text-gray-600 max-w-xl mx-auto">
    //                  Explore our specialized medical departments staffed with expert doctors.
    //             </p>
    //         </div>

    //         <div className='flex space-x-4 overflow-x-auto mb-8'>
    //             {departments.map((dept)=>(
    //                 <button 
    //                 key={dept._id}
    //                 className={`px-4 py-2 rounded-lg ${activeTab === dept._id ? 'bg-[#008e9b] text-white' : 'bg-gray-200 text-black'}`}
    //                 onClick={()=>setActiveTab(dept._id)}
    //                 > 
    //                 {dept.name || "Unnamed Department"}
    //                 </button>
    //             ))}
    //         </div>
    //     </div>

    // </section>
  )
}

export default Departments