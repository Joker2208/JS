import { Routes } from 'react-router'
import { Route } from 'react-router' 
import  Home  from './components/Home'
import  About  from './components/About'
import  Contact  from './components/Contact'
import Navbar from './components/Navbar'
import NotFound from './components/NotFound'

function App() {
  return (
   <div>
    <Navbar />
      <Routes>
         <Route path='/' element={< Home />} />
         <Route path='/about' element={< About />} />
         <Route path='/contact' element={< Contact />}/>
         <Route path='/*' element={< NotFound />} />
      </Routes>
   </div>
  )
}

export default App
