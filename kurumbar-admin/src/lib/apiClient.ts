import axios from 'axios'
import { getApiBaseUrl } from './adminApi'

export const apiClient = axios.create({
  baseURL: getApiBaseUrl(),
  withCredentials: true,
})
