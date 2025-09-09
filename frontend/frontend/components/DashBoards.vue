
<template>
  <div style="max-width: 800px; margin: 20px auto; padding: 20px;">
    <h1>Мои посты</h1>
    <button @click="logout" style="margin-bottom: 20px; padding: 8px 16px; background: #dc3545; color: white; border: none;">
      Выйти
    </button>
    <form @submit.prevent="savePost" style="margin-bottom: 30px; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
      <input v-model="form.title" placeholder="Заголовок" required style="width: 100%; padding: 8px; margin-bottom: 10px;" />
      <textarea v-model="form.content" placeholder="Содержание" required style="width: 100%; padding: 8px; margin-bottom: 10px; height: 100px;"></textarea>
      <button type="submit" style="padding: 10px 20px; background: #28a745; color: white; border: none; cursor: pointer;">
        {{ editingId ? 'Обновить' : 'Добавить' }}
      </button>
      <button v-if="editingId" type="button" @click="cancelEdit" style="margin-left: 10px; padding: 10px 20px;">Отмена</button>
    </form>
    <div v-for="post in posts" :key="post.id" style="padding: 15px; margin-bottom: 15px; border: 1px solid #eee; border-radius: 8px;">
      <h3>{{ post.title }}</h3>
      <p>{{ post.content }}</p>
      <button @click="editPost(post)" style="margin-right: 10px; padding: 5px 10px;">✏️ Редактировать</button>
      <button @click="deletePost(post.id)" style="padding: 5px 10px; background: #dc3545; color: white;">🗑️ Удалить</button>
    </div>
  </div>
</template>

<script>
import { ref, onMounted } from 'vue';
import { useAuthStore } from '@/stores/auth';
import axios from 'axios';
import { useRouter } from 'vue-router';

export default {
  setup() {
    const posts = ref([]);
    const form = ref({ title: '', content: '' });
    const editingId = ref(null);
    const authStore = useAuthStore();
    const router = useRouter();

    const fetchPosts = async () => {
      try {
        const res = await axios.get('http://localhost:3000/api/posts');
        posts.value = res.data;
      } catch (err) {
        console.error('Не удалось загрузить посты');
      }
    };

    const savePost = async () => {
      try {
        if (editingId.value) {
          await axios.put(`http://localhost:3000/api/posts/${editingId.value}`, form.value);
        } else {
          await axios.post('http://localhost:3000/api/posts', form.value);
        }
        resetForm();
        fetchPosts();
      } catch (err) {
        alert('Ошибка сохранения');
      }
    };

    const editPost = (post) => {
      form.value = { title: post.title, content: post.content };
      editingId.value = post.id;
    };

    const cancelEdit = () => {
      resetForm();
    };

    const resetForm = () => {
      form.value = { title: '', content: '' };
      editingId.value = null;
    };

    const deletePost = async (id) => {
      if (confirm('Удалить пост?')) {
        try {
          await axios.delete(`http://localhost:3000/api/posts/${id}`);
          fetchPosts();
        } catch (err) {
          alert('Ошибка удаления');
        }
      }
    };

    const logout = () => {
      authStore.logout();
      router.push('/login');
    };

    onMounted(() => {
      fetchPosts();
    });

    return {
      posts,
      form,
      editingId,
      savePost,
      editPost,
      cancelEdit,
      deletePost,
      logout,
    };
  }
};
</script>