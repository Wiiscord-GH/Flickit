import { useContext } from 'react'
import { AuthContext } from '../lib/auth'

// Anmeldestatus und eigenes Profil (Username, Rolle), siehe AuthProvider
function useAuth() {
  return useContext(AuthContext)
}

export default useAuth
