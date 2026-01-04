const Note = require('../models/Note');

// @desc    Créer une note
// @route   POST /api/notes
// @access  Private/Student
exports.createNote = async (req, res) => {
  try {
    const { courseId, moduleId, lessonId, content, timestamp, isBookmark, tags } = req.body;
    const studentId = req.user.id.toString();

    const note = await Note.create({
      studentId,
      courseId,
      moduleId,
      lessonId,
      content,
      timestamp: timestamp || 0,
      isBookmark: isBookmark || false,
      tags: tags || []
    });

    res.status(201).json({
      success: true,
      message: 'Note créée avec succès',
      data: { note }
    });
  } catch (error) {
    console.error('Erreur lors de la création de la note:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création de la note'
    });
  }
};

// @desc    Obtenir les notes d'un étudiant
// @route   GET /api/notes
// @access  Private/Student
exports.getMyNotes = async (req, res) => {
  try {
    const { courseId, lessonId, isBookmark } = req.query;
    const studentId = req.user.id.toString();

    const query = { studentId };
    if (courseId) query.courseId = courseId;
    if (lessonId) query.lessonId = lessonId;
    if (isBookmark !== undefined) query.isBookmark = isBookmark === 'true';

    const notes = await Note.find(query)
      .populate('courseId', 'title slug')
      .populate('moduleId', 'title')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: notes.length,
      data: { notes }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des notes:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des notes'
    });
  }
};

// @desc    Mettre à jour une note
// @route   PUT /api/notes/:id
// @access  Private/Student
exports.updateNote = async (req, res) => {
  try {
    const { id } = req.params;
    const { content, isBookmark, tags } = req.body;
    const studentId = req.user.id.toString();

    const note = await Note.findById(id);
    if (!note) {
      return res.status(404).json({
        success: false,
        message: 'Note non trouvée'
      });
    }

    if (note.studentId !== studentId) {
      return res.status(403).json({
        success: false,
        message: 'Vous n\'avez pas la permission de modifier cette note'
      });
    }

    if (content !== undefined) note.content = content;
    if (isBookmark !== undefined) note.isBookmark = isBookmark;
    if (tags !== undefined) note.tags = tags;

    await note.save();

    res.json({
      success: true,
      message: 'Note mise à jour avec succès',
      data: { note }
    });
  } catch (error) {
    console.error('Erreur lors de la mise à jour de la note:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour de la note'
    });
  }
};

// @desc    Supprimer une note
// @route   DELETE /api/notes/:id
// @access  Private/Student
exports.deleteNote = async (req, res) => {
  try {
    const { id } = req.params;
    const studentId = req.user.id.toString();

    const note = await Note.findById(id);
    if (!note) {
      return res.status(404).json({
        success: false,
        message: 'Note non trouvée'
      });
    }

    if (note.studentId !== studentId) {
      return res.status(403).json({
        success: false,
        message: 'Vous n\'avez pas la permission de supprimer cette note'
      });
    }

    await Note.findByIdAndDelete(id);

    res.json({
      success: true,
      message: 'Note supprimée avec succès'
    });
  } catch (error) {
    console.error('Erreur lors de la suppression de la note:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression de la note'
    });
  }
};

