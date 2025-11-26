from django.db import models

class Task(models.Model):
    title = models.CharField(max_length=200)
    due_date = models.DateField()
    estimated_hours = models.IntegerField(help_text="Estimated time in hours")
    importance = models.IntegerField(help_text="1-10 scale")
    description = models.TextField(blank=True, default="")
    completed = models.BooleanField(default=False)
    dependencies = models.ManyToManyField('self', symmetrical=False, blank=True, related_name='blocking')
    
    def __str__(self):
        return self.title
